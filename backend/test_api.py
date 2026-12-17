import json
import tempfile
import unittest
import wave
from io import BytesIO
from pathlib import Path
from threading import Event
from time import sleep
from types import SimpleNamespace
from unittest.mock import Mock, patch

import av
import numpy as np
from fastapi.testclient import TestClient
from PIL import Image
from starlette.datastructures import UploadFile

from .main import BODY_LIMITS, RequestLimits, create_app
from .models import SERVICE_NAMES, Service, transcribe_speech
from .vision import CLASSES, CLIP_PROMPTS, classify, classify_clip

FIXTURES = json.loads(Path(__file__).with_name("fixtures").joinpath("api.json").read_text(encoding="utf-8"))


def photo(kind="JPEG", size=(40, 60)):
    output = BytesIO()
    Image.new("RGB", size).save(output, format=kind)
    return output.getvalue()


def wav(samples=16_000):
    output = BytesIO()
    with wave.open(output, "wb") as recording:
        recording.setparams((1, 2, 16_000, 0, "NONE", "not compressed"))
        recording.writeframes(b"\x14\x00" * samples)
    return output.getvalue()


class ContractTests(unittest.TestCase):
    def setUp(self):
        self.scores = (0.9, 0.05, 0.05)
        self.services = {
            "vision": Service("ready", "fixture-only", lambda _: classify(self.scores, 0.8)),
            "transcription": Service("ready", "fixture-only", self.transcribe),
            "translate_en_id": Service("ready", "fixture-only", lambda _: "Selamat pagi."),
            "translate_id_en": Service("ready", "fixture-only", lambda _: "Good morning."),
        }
        self.client = self.enterContext(TestClient(create_app(services=self.services)))

    def transcribe(self, samples, language):
        self.assertEqual(samples.dtype, np.float32)
        return FIXTURES[f"process_{language}"]["transcript"]

    def post_photo(self, payload):
        return self.client.post("/api/v1/vision/predict", files={"image": ("sample.jpg", payload)})

    def talk(self, language="en", payload=None, path="process"):
        return self.client.post(f"/api/v1/talk/{path}", files={"audio": ("sample.wav", wav() if payload is None else payload)},
                                data={"source_language": language})

    def assert_fixture(self, actual, example):
        self.assertEqual(actual.keys(), example.keys())
        for key, value in example.items():
            if key.endswith("_ms"):
                self.assertGreaterEqual(actual[key], 0)
            else:
                self.assertEqual(actual[key], value)

    def test_health_status_and_visual_outcomes(self):
        self.assertEqual(self.client.get("/health").json(), FIXTURES["health"])
        services = self.client.get("/api/v1/status").json()["services"]
        self.assertEqual(set(services), set(SERVICE_NAMES))
        self.assertTrue(all(service["state"] == "ready" for service in services.values()))
        for kind in ("JPEG", "PNG", "WEBP"):
            self.assert_fixture(self.post_photo(photo(kind)).json(), FIXTURES["vision_accept"])
        self.scores = (0.20, 0.65, 0.15)
        self.assert_fixture(self.post_photo(photo()).json(), FIXTURES["vision_reject"])
        self.scores = (0.05, 0.80, 0.15)
        self.assertEqual(self.post_photo(photo()).json()["culture_id"], "batik-making")
        self.scores = (0.05, 0.10, 0.85)
        rejected = self.post_photo(photo()).json()
        self.assertEqual(rejected["rejection_reason"], "unknown")
        self.assertIsNone(rejected["description"])
        self.assertIsNone(rejected["audio_url"])

    def test_photo_narration(self):
        for scores, subject, term in (
            ((0.9, 0.05, 0.05), "lawang-sewu", "Lawang Sewu"),
            ((0.05, 0.9, 0.05), "batik-making", "canting"),
        ):
            self.scores = scores
            result = self.post_photo(photo()).json()
            self.assertIn(term, result["description"])
            self.assertEqual(result["audio_url"], f"/api/v1/narration/{subject}.mp3")
            audio = self.client.get(result["audio_url"])
            self.assertEqual(audio.headers["content-type"], "audio/mpeg")
            with av.open(BytesIO(audio.content)) as mp3:
                self.assertTrue(any(np.any(frame.to_ndarray()) for frame in mp3.decode(audio=0)))
        self.assertEqual(self.client.get("/api/v1/narration/unknown.mp3").status_code, 404)

    def test_clip_groups_prompt_probabilities_before_threshold(self):
        for totals, expected in (
            ((0.95, 0.03, 0.02), "lawang-sewu"),
            ((0.05, 0.77, 0.18), "batik-making"),
            ((0.05, 0.05, 0.90), None),
            ((0.91, 0.05, 0.04), None),
            ((0.05, 0.70, 0.25), None),
        ):
            probabilities = np.concatenate([
                np.full(len(CLIP_PROMPTS[label]), total / len(CLIP_PROMPTS[label]))
                for label, total in zip(CLASSES, totals)
            ])
            self.assertEqual(classify_clip(probabilities)["culture_id"], expected)

    def test_validation_and_request_limits(self):
        fixture = FIXTURES["invalid_media"]
        response = self.post_photo(b"fake image")
        self.assertEqual((response.status_code, response.json()), (fixture["status"], fixture["body"]))
        self.assertEqual(self.post_photo(photo("BMP")).status_code, 422)
        self.assertEqual(self.post_photo(photo(size=(1, 50))).status_code, 422)
        self.assertEqual(self.talk(payload=b"").json()["error"]["code"], "invalid_media")
        self.assertEqual(self.talk(payload=wav(240_000)).status_code, 200)
        self.assertEqual(self.talk(payload=wav(240_001)).json()["error"]["code"], "audio_too_long")
        self.assertEqual(self.talk("fr").json()["error"]["code"], "unsupported_language")
        path = "/api/v1/talk/translate"
        response = self.client.post(path, content=iter([b"x" * BODY_LIMITS[path], b"x"]))
        self.assertEqual(response.json()["error"]["code"], "upload_too_large")
        response = self.client.post(path, json={"source_language": "en", "text": "  "})
        self.assertEqual(response.json()["error"]["code"], "invalid_text")
        response = self.client.post(path, json={"source_language": ["secret"], "text": "secret"})
        self.assertNotIn("secret", response.text)
        self.assertIn("no-store", response.headers["cache-control"])

    def test_both_directions_and_partial_failure(self):
        for source in ("en", "id"):
            response = self.talk(source)
            self.assertEqual(response.status_code, 200)
            self.assert_fixture(response.json(), FIXTURES[f"process_{source}"])
            transcript = self.talk(source, path="transcribe").json()
            translated = self.client.post("/api/v1/talk/translate",
                                          json={"source_language": source, "text": transcript["transcript"]})
            self.assertEqual(translated.json()["translated_text"], response.json()["translated_text"])
        self.services["translate_en_id"].state = "failed"
        response = self.talk()
        fixture = FIXTURES["translation_failure"]
        self.assertEqual(response.status_code, fixture["status"])
        self.assert_fixture(response.json()["error"], fixture["body"]["error"])
        self.services["transcription"].infer = lambda *_: ""
        self.assertEqual(self.talk().json()["error"]["code"], "no_speech")

    def test_unclear_audio_needs_review_before_translation(self):
        model = Mock()
        audio = np.zeros(16000, dtype=np.float32)
        self.assertEqual(transcribe_speech(model, audio, "id"), "")
        model.transcribe.assert_not_called()
        audio[400:800] = 0.01
        uncertain = SimpleNamespace(text="Selamat surah.", avg_logprob=-1.1, no_speech_prob=0.2,
                                    compression_ratio=0.6)
        clear = SimpleNamespace(text="Selamat sore.", avg_logprob=-0.4, no_speech_prob=0.1,
                                compression_ratio=0.6)
        model.transcribe.side_effect = [([uncertain], None), ([clear], None)]
        self.services["transcription"].infer = lambda _, lang: transcribe_speech(model, audio, lang)
        translator = Mock()
        self.services["translate_id_en"].infer = translator
        response = self.talk("id")
        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.json()["error"]["code"], "unclear_speech")
        self.assertEqual(response.json()["error"]["transcript"], clear.text)
        translator.assert_not_called()
        self.assertAlmostEqual(float(model.transcribe.call_args.args[0].max()), 0.1)
        uncertain.text = "Selamat sore"
        model.transcribe.side_effect = [([uncertain], None), ([clear], None)]
        self.assertEqual(transcribe_speech(model, audio, "id"), clear.text)
        audio[-400:] = 0.01
        uncertain.no_speech_prob = 0.51
        model.transcribe.side_effect = [([uncertain], None)]
        self.assertEqual(self.talk("id").json()["error"]["code"], "unclear_speech")
        translator.assert_not_called()

    def test_translation_preserves_terms_and_original_transcript(self):
        self.services["transcription"].infer = lambda *_: "Bahasa Indonesia."
        result = self.talk("id").json()
        self.assertEqual(result["transcript"], "Bahasa Indonesia.")
        self.assertEqual(result["translated_text"], "Indonesian.")
        self.services["translate_id_en"].infer = lambda text: text
        response = self.client.post("/api/v1/talk/translate", json={
            "source_language": "id", "text": "Belajar membatik di Lawang Sewu?",
        })
        self.assertEqual(response.json()["translated_text"], 'Belajar membuat batik di "Lawang Sewu"?')

    def test_conversational_translation_keeps_spoken_input(self):
        original = "Gue nggak pengen ke Lawang Sewu."
        self.services["transcription"].infer = lambda *_: original
        self.services["translate_id_en"].infer = lambda text: text
        result = self.talk("id").json()
        self.assertEqual(result["transcript"], original)
        self.assertEqual(result["translated_text"], 'Saya tidak ingin ke "Lawang Sewu".')
        self.services["translate_en_id"].infer = lambda _: "Aku tidak tahu."
        self.assertEqual(self.talk().json()["translated_text"], "Saya nggak tahu.")
        result = self.client.post("/api/v1/talk/translate", json={
            "source_language": "en", "text": "Can I take a picture here?",
        })
        self.assertEqual(result.json()["translated_text"], "Bisa foto di sini nggak?")

    def test_http_cors_and_close_after_failed_decode(self):
        for origin, allowed in (("http://localhost:3000", True), ("https://other.example", False)):
            result = self.client.options("/api/v1/talk/process", headers={
                "Origin": origin, "Access-Control-Request-Method": "POST",
            })
            self.assertEqual("access-control-allow-origin" in result.headers, allowed)
        closed = []
        original_close = UploadFile.close

        async def close(upload):
            await original_close(upload)
            closed.append(upload.file)

        with patch.object(UploadFile, "close", close):
            self.assertEqual(self.post_photo(b"x" * 1_200_000).status_code, 422)
        self.assertTrue(closed)
        self.assertTrue(all(file.closed for file in closed))

    def test_timeout_retains_worker_capacity(self):
        release = Event()
        started = Event()
        finished = Event()

        def slow(_):
            started.set()
            release.wait(5)
            finished.set()
            return "Recovered"

        self.services["translate_en_id"].infer = slow
        with TestClient(create_app(services=self.services, inference_seconds=0.1)) as client:
            path = "/api/v1/talk/translate"
            message = {"source_language": "en", "text": "test"}
            try:
                self.assertEqual(client.post(path, json=message).status_code, 504)
                self.assertTrue(started.is_set())
                response = client.post(path, json=message)
                self.assertEqual(response.json()["error"]["code"], "busy")
                self.assertEqual(response.headers["retry-after"], "1")
            finally:
                release.set()
            self.assertTrue(finished.wait(2))
            for _ in range(20):
                response = client.post(path, json=message)
                if response.status_code == 200:
                    break
                sleep(0.01)
            self.assertEqual(response.json()["translated_text"], "Recovered")

    def test_missing_and_failed_models_report_readiness(self):
        with tempfile.TemporaryDirectory() as local:
            root = Path(local)
            (root / "vision").mkdir()
            with TestClient(create_app(model_root=root)) as client:
                for _ in range(20):
                    states = client.get("/api/v1/status").json()["services"]
                    if states["vision"]["state"] == "failed":
                        break
                    sleep(0.01)
                self.assertEqual(states["vision"]["state"], "failed")
                self.assertEqual(states["transcription"]["state"], "unconfigured")
                response = client.post("/api/v1/talk/translate", json={"source_language": "id", "text": "test"})
                self.assertEqual(response.json()["error"]["code"], "model_unavailable")


class DisconnectTests(unittest.IsolatedAsyncioTestCase):
    async def test_disconnect_during_upload_releases_admission(self):
        async def unexpected(*_):
            self.fail("Disconnected uploads should exit before routing or responding.")

        middleware = RequestLimits(unexpected)
        messages = iter(({"type": "http.request", "body": b"partial", "more_body": True},
                         {"type": "http.disconnect"}))

        async def receive():
            return next(messages)

        await middleware({"type": "http", "method": "POST", "path": "/api/v1/talk/process"}, receive, unexpected)
        self.assertFalse(middleware.active)
