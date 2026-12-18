import asyncio
import logging
import os
import re
from contextlib import asynccontextmanager
from pathlib import Path
from time import perf_counter
from typing import Annotated

import av
from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse, Response
from PIL import Image
from pydantic import BaseModel, Field
from starlette.exceptions import HTTPException
from starlette.middleware.cors import CORSMiddleware

from .audio import AudioTooLong, decode_audio
from .models import MODEL_ROOT, SERVICE_NAMES, InputTooLong, Service, UnclearSpeech, preload
from .vision import image_tensor

LOGGER = logging.getLogger("local_buddy")
MAX_IMAGE_BYTES = 8 * 1024 * 1024
MAX_AUDIO_BYTES = 3 * 1024 * 1024
MAX_TEXT_LENGTH = 1000
BODY_LIMITS = {
    "/api/v1/vision/predict": MAX_IMAGE_BYTES + 64 * 1024,
    "/api/v1/talk/transcribe": MAX_AUDIO_BYTES + 64 * 1024,
    "/api/v1/talk/process": MAX_AUDIO_BYTES + 64 * 1024,
    "/api/v1/talk/translate": 16 * 1024,
}
UPLOAD_SECONDS = 15
INFERENCE_SECONDS = 10
TARGET = {"en": "id", "id": "en"}
GLOSSARY = {
    "id": {
        "bahasa indonesia": "Indonesian",
        "bahasa inggris": "English",
        "bisa foto di sini nggak": "Can I take a photo here",
        "boleh foto di sini": "Can I take a photo here",
    },
    "en": {
        "indonesian": "Bahasa Indonesia",
        "english": "Bahasa Inggris",
        "can i take a picture here": "Bisa foto di sini nggak",
        "can i take a photo here": "Bisa foto di sini nggak",
        "where is the ticket counter": "Loket tiketnya di mana",
        "how much is this": "Ini berapa harganya",
    },
}
SPOKEN_WORDS = {
    "gue": "saya", "lu": "kamu", "lo": "kamu",
    "gak": "tidak", "nggak": "tidak", "ngga": "tidak", "enggak": "tidak",
    "udah": "sudah", "pengen": "ingin", "gimana": "bagaimana",
    "makasih": "terima kasih", "membatik": "membuat batik",
}
DESCRIPTIONS = {
    "lawang-sewu": (
        "Lawang Sewu once housed a railway company's headquarters in Semarang. "
        "Locals gave the building its Javanese name, meaning a thousand doors, because of its many doorways."
    ),
    "batik-making": (
        "To make batik by hand, an artisan uses a canting to draw lines of hot wax on cloth. "
        "When the artisan dips the cloth in dye, the wax keeps the dye out of those lines."
    ),
}


def normalize_word(word: re.Match) -> str:
    original = word.group()
    replacement = SPOKEN_WORDS.get(original.casefold())
    if not replacement:
        return original
    return replacement.capitalize() if original[0].isupper() else replacement


def conversational_translation(text, source, infer):
    term = text.rstrip(".!?")
    match = GLOSSARY[source].get(term.casefold())
    if match:
        return match + text[len(term):]
    if source == "id":
        prepared = re.sub(r"\b\w+\b", normalize_word, text)
        prepared = re.sub(r'(?<!")\bLawang Sewu\b(?!")', '"Lawang Sewu"', prepared, flags=re.I)
        return infer(prepared)
    result = infer(text)
    result = re.sub(r"^Aku\b", "Saya", result)
    result = re.sub(r"^Saya ingin\b", "Saya mau", result)
    result = re.sub(r"^Dapatkah saya\b", "Bisa saya", result)
    result = re.sub(r"^Dimana\b", "Di mana", result)
    return re.sub(r"\btidak\b", "nggak", result)


class APIError(Exception):
    def __init__(self, status: int, code: str, message: str, **context):
        self.status = status
        self.body = {"error": {"code": code, "message": message, **context}}

    def response(self):
        headers = {"Cache-Control": "no-store"}
        if self.body["error"]["code"] == "busy":
            headers["Retry-After"] = "1"
        return JSONResponse(self.body, status_code=self.status, headers=headers)


def busy():
    return APIError(503, "busy", "The service is busy. Try again shortly.")


def upload_too_large():
    return APIError(413, "upload_too_large", "The upload exceeds the size limit.")


class RequestLimits:
    def __init__(self, app):
        self.app = app
        self.active = False

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] != "POST" or scope["path"] not in BODY_LIMITS:
            await self.app(scope, receive, send)
            return
        if self.active:
            await busy().response()(scope, receive, send)
            return
        self.active = True
        body = bytearray()
        delivered = False
        try:
            try:
                async with asyncio.timeout(UPLOAD_SECONDS):
                    while True:
                        chunk = await receive()
                        if chunk["type"] == "http.disconnect":
                            return
                        if len(body) + len(chunk["body"]) > BODY_LIMITS[scope["path"]]:
                            await upload_too_large().response()(scope, receive, send)
                            return
                        body.extend(chunk["body"])
                        if not chunk.get("more_body", False):
                            break
                del chunk
            except TimeoutError:
                error = APIError(408, "upload_timeout", "The upload took too long.")
                await error.response()(scope, receive, send)
                return

            async def receive_body():
                nonlocal delivered
                if not delivered:
                    delivered = True
                    payload = bytes(body)
                    body.clear()
                    return {"type": "http.request", "body": payload, "more_body": False}
                return await receive()

            async def send_no_store(message):
                if message["type"] == "http.response.start":
                    if not any(key == b"cache-control" for key, _ in message["headers"]):
                        message["headers"].append((b"cache-control", b"no-store"))
                await send(message)

            await self.app(scope, receive_body, send_no_store)
        finally:
            body.clear()
            self.active = False


class TranslateRequest(BaseModel):
    source_language: str
    text: Annotated[str, Field(max_length=MAX_TEXT_LENGTH)]


def elapsed(start: float) -> float:
    return round((perf_counter() - start) * 1000, 2)


def target_for(source: str) -> str:
    if source not in TARGET:
        raise APIError(422, "unsupported_language", "Choose English or Indonesian.")
    return TARGET[source]


async def media_bytes(upload: UploadFile, limit: int) -> bytes:
    try:
        data = await upload.read(limit + 1)
    finally:
        await upload.close()
    if len(data) > limit:
        raise upload_too_large()
    if not data:
        raise APIError(422, "invalid_media", "The uploaded file is empty.")
    return data


def create_app(model_root: Path = MODEL_ROOT, services: dict[str, Service] | None = None,
               inference_seconds: float = INFERENCE_SECONDS) -> FastAPI:
    load_models = services is None
    if services is None:
        services = {
            name: Service("loading" if (model_root / name).exists() else "unconfigured")
            for name in SERVICE_NAMES
        }
    job: asyncio.Future | None = None

    @asynccontextmanager
    async def lifespan(_):
        loader = asyncio.create_task(asyncio.to_thread(preload, model_root, services)) if load_models else None
        try:
            yield
        finally:
            if loader is not None:
                await loader
            if job is not None:
                await asyncio.gather(job, return_exceptions=True)

    app = FastAPI(lifespan=lifespan)
    app.add_middleware(RequestLimits)
    origins = [
        origin.strip() for origin in os.getenv("LOCAL_BUDDY_ORIGINS", "http://localhost:3000").split(",")
        if origin.strip() and "*" not in origin
    ]
    app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST"],
                       allow_headers=["Content-Type"])

    async def run_inference(service_name, work, deadline=None):
        nonlocal job
        if job is not None and not job.done():
            raise busy()
        timeout = inference_seconds if deadline is None else deadline - perf_counter()
        timeout_error = APIError(504, "processing_timeout", "Processing took too long. Try again shortly.")
        if timeout <= 0:
            raise timeout_error

        def execute():
            try:
                return work(services[service_name])
            except APIError:
                raise
            except Exception as exc:
                LOGGER.error("inference_failed service=%s type=%s", service_name, type(exc).__name__)
                raise APIError(503, "model_failure", "The model failed. Try again shortly.") from None

        def release(future):
            nonlocal job
            if not future.cancelled():
                future.exception()
            if job is future:
                job = None

        task = asyncio.get_running_loop().run_in_executor(None, execute)
        job = task
        task.add_done_callback(release)
        try:
            return await asyncio.wait_for(asyncio.shield(task), timeout=timeout)
        except TimeoutError:
            raise timeout_error from None

    def ready(service):
        if service.state != "ready":
            code = "model_failure" if service.state == "failed" else "model_unavailable"
            raise APIError(503, code, "The model is currently unavailable.")
        return service.infer

    async def transcribe(data, source, deadline=None):
        def work(service):
            try:
                audio = decode_audio(data)
            except AudioTooLong:
                raise APIError(422, "audio_too_long", "Record up to 15 seconds.") from None
            except (av.FFmpegError, ValueError, OSError):
                raise APIError(422, "invalid_media", "Choose a supported recording and try again.") from None
            start = perf_counter()
            try:
                transcript = ready(service)(audio, source).strip()
            except UnclearSpeech as exc:
                raise APIError(422, "unclear_speech", "Check the transcript or record again.",
                               transcript=str(exc), source_language=source) from None
            if not transcript:
                raise APIError(422, "no_speech", "No speech was detected. Try again or type your message.")
            return {"transcript": transcript, "source_language": source, "transcription_ms": elapsed(start)}

        return await run_inference("transcription", work, deadline)

    async def translate(text, source, target, deadline=None):
        text = text.strip()
        if not text:
            raise APIError(422, "invalid_text", "Enter a message to translate.")
        if len(text) > MAX_TEXT_LENGTH:
            raise APIError(422, "invalid_text", "Shorten the message and try again.")

        def work(service):
            start = perf_counter()
            try:
                result = conversational_translation(text, source, ready(service))
            except InputTooLong:
                raise APIError(422, "invalid_text", "Shorten the message and try again.") from None
            if not result:
                raise APIError(503, "model_failure", "The model produced an empty translation.")
            return {
                "translated_text": result,
                "source_language": source,
                "target_language": target,
                "translation_ms": elapsed(start),
            }

        return await run_inference(f"translate_{source}_{target}", work, deadline)

    @app.exception_handler(APIError)
    async def handle_error(_, exc):
        return exc.response()

    @app.exception_handler(RequestValidationError)
    async def handle_validation(_, exc):
        if any(error["loc"] == ("body", "source_language") and error["type"] != "missing"
               for error in exc.errors()):
            return APIError(422, "unsupported_language", "Choose English or Indonesian.").response()
        return APIError(422, "invalid_request", "Check the required fields and format.").response()

    @app.exception_handler(HTTPException)
    async def handle_http_error(_, exc):
        return APIError(exc.status_code, "invalid_request", "The request could not be accepted.").response()

    @app.get("/health")
    async def health():
        return {"status": "ok"}

    @app.get("/api/v1/status")
    async def status():
        return JSONResponse({"services": {
            name: {"state": service.state, "model_version": service.model_version}
            for name, service in services.items()
        }}, headers={"Cache-Control": "no-store"})

    @app.get("/api/v1/narration/{culture_id}.mp3", response_class=FileResponse)
    async def narration(culture_id: str):
        if culture_id not in DESCRIPTIONS:
            raise APIError(404, "unknown_culture", "No narration is available for this subject.")
        path = Path(__file__).with_name("narration") / f"{culture_id}.mp3"
        return FileResponse(path, media_type="audio/mpeg")

    @app.post("/api/v1/vision/predict")
    async def predict(image: Annotated[UploadFile, File()]):
        data = await media_bytes(image, MAX_IMAGE_BYTES)

        def work(service):
            try:
                pixels = image_tensor(data)
            except (Image.DecompressionBombError, OSError, ValueError):
                raise APIError(422, "invalid_media", "Choose a supported photo and try again.") from None
            start = perf_counter()
            prediction = ready(service)(pixels)
            culture_id = prediction["culture_id"]
            return {
                **prediction, "inference_ms": elapsed(start), "model_version": service.model_version,
                "description": DESCRIPTIONS.get(culture_id),
                "audio_url": str(app.url_path_for("narration", culture_id=culture_id)) if culture_id else None,
                "content_status": "Sample content" if culture_id else None,
            }

        return await run_inference("vision", work)

    @app.post("/api/v1/talk/transcribe")
    async def transcribe_audio(audio: Annotated[UploadFile, File()], source_language: Annotated[str, Form()]):
        target_for(source_language)
        return await transcribe(await media_bytes(audio, MAX_AUDIO_BYTES), source_language)

    @app.post("/api/v1/talk/translate")
    async def translate_text(payload: TranslateRequest):
        return await translate(payload.text, payload.source_language, target_for(payload.source_language))

    @app.post("/api/v1/talk/process")
    async def process_audio(request: Request, audio: Annotated[UploadFile, File()],
                            source_language: Annotated[str, Form()]):
        start = perf_counter()
        target = target_for(source_language)
        data = await media_bytes(audio, MAX_AUDIO_BYTES)
        deadline = perf_counter() + inference_seconds
        original = await transcribe(data, source_language, deadline)
        del data
        if await request.is_disconnected():
            return Response(status_code=499)
        try:
            translation = await translate(original["transcript"], source_language, target, deadline)
        except APIError as exc:
            exc.body["error"].update(original, target_language=target)
            raise
        return {**original, **translation, "total_processing_ms": elapsed(start)}

    return app


app = create_app(Path(os.getenv("LOCAL_BUDDY_MODEL_ROOT", str(MODEL_ROOT))))
