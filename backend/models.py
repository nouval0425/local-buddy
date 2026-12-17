import hashlib
import json
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

import numpy as np

from .vision import (CLASSES, CLIP_PROMPTS, CLIP_REPO, CLIP_REVISION, CLIP_SHA256,
                     PREPROCESSING, SHAPE, classify, classify_clip)

LOGGER = logging.getLogger("local_buddy")
SERVICE_NAMES = ("vision", "transcription", "translate_en_id", "translate_id_en")
MODEL_ROOT = Path(".local/models")


@dataclass
class Service:
    state: str = "unconfigured"
    model_version: str | None = None
    infer: Callable | None = None


def load_clip(directory: Path) -> Callable:
    with (directory / "pytorch_model.bin").open("rb") as source:
        if hashlib.file_digest(source, "sha256").hexdigest() != CLIP_SHA256:
            raise ValueError("Unexpected CLIP checkpoint")
    import torch
    from transformers import CLIPModel, CLIPProcessor

    torch.set_num_threads(4)
    processor = CLIPProcessor.from_pretrained(directory, local_files_only=True, use_fast=False)
    model = CLIPModel.from_pretrained(directory, local_files_only=True).eval()
    prompts = [prompt for label in CLASSES for prompt in CLIP_PROMPTS[label]]
    with torch.inference_mode():
        text = model.get_text_features(**processor(text=prompts, padding=True, return_tensors="pt"))

    @torch.inference_mode()
    def predict(pixels: np.ndarray) -> dict:
        inputs = processor(images=pixels.astype(np.uint8), return_tensors="pt")
        image = model.get_image_features(**inputs)
        logits = torch.nn.functional.cosine_similarity(image, text) * model.logit_scale.exp()
        return classify_clip(logits.softmax(dim=0).numpy())

    predict(np.zeros(SHAPE, dtype=np.float32))
    return predict


def load_vision(directory: Path, metadata: dict) -> Callable:
    if metadata["version"] == f"{CLIP_REPO}@{CLIP_REVISION}":
        return load_clip(directory)
    if metadata["classes"] != list(CLASSES) or metadata["preprocessing"] != PREPROCESSING:
        raise ValueError("Incompatible vision artifact")
    threshold = float(metadata["threshold"])
    if not 0 <= threshold <= 1:
        raise ValueError("Invalid threshold")
    checkpoint = directory / "vision.keras"
    with checkpoint.open("rb") as source:
        if hashlib.file_digest(source, "sha256").hexdigest() != metadata["weights_sha256"]:
            raise ValueError("The checkpoint differs from the calibrated artifact.")
    from tensorflow import keras

    model = keras.models.load_model(checkpoint, compile=False)
    if model.input_shape != (None, *SHAPE) or model.output_shape != (None, len(CLASSES)):
        raise ValueError("Incompatible vision model shape")

    def predict(pixels: np.ndarray) -> dict:
        return classify(model(pixels[None, ...], training=False).numpy()[0], threshold)

    predict(np.zeros(SHAPE, dtype=np.float32))
    return predict


def load_transcription(directory: Path) -> Callable:
    from faster_whisper import WhisperModel

    model = WhisperModel(str(directory), device="cpu", compute_type="int8", cpu_threads=4,
                         local_files_only=True)

    def transcribe(audio: np.ndarray, language: str) -> str:
        hints = "pagi, siang, sore, malam, tiket, Lawang Sewu, batik, canting, Semarang, Pekalongan"
        segments, _ = model.transcribe(audio, language=language, beam_size=1, vad_filter=True,
                                       hotwords=hints if language == "id" else None,
                                       condition_on_previous_text=False)
        return " ".join(segment.text.strip() for segment in segments).strip()

    return transcribe


def load_translation(directory: Path) -> Callable:
    import torch
    from transformers import MarianMTModel, MarianTokenizer

    torch.set_num_threads(4)
    tokenizer = MarianTokenizer.from_pretrained(directory, local_files_only=True)
    model = MarianMTModel.from_pretrained(directory, local_files_only=True).eval()

    def translate(text: str) -> str:
        inputs = tokenizer(text, return_tensors="pt", verbose=False)
        if inputs.input_ids.shape[-1] > model.config.max_position_embeddings:
            raise InputTooLong
        with torch.inference_mode():
            generated = model.generate(**inputs, max_new_tokens=model.config.max_position_embeddings - 1)
        return tokenizer.decode(generated[0], skip_special_tokens=True).strip()

    return translate


class InputTooLong(ValueError):
    pass


def preload(root: Path, services: dict[str, Service]) -> None:
    for name, service in services.items():
        directory = root / name
        if service.state != "loading":
            continue
        try:
            metadata = json.loads((directory / "model.json").read_text(encoding="utf-8"))
            version = metadata["version"]
            if not isinstance(version, str) or not version.strip():
                raise ValueError("Missing model revision")
            if name == "vision":
                infer = load_vision(directory, metadata)
                if version == f"{CLIP_REPO}@{CLIP_REVISION}":
                    version += "/local-buddy-v1"
            elif name == "transcription":
                infer = load_transcription(directory)
            else:
                expected = name.removeprefix("translate_").split("_")
                if metadata["languages"] != expected:
                    raise ValueError("Incorrect translation direction")
                infer = load_translation(directory)
            service.infer = infer
            service.model_version = version
            service.state = "ready"
        except Exception as exc:
            LOGGER.error("model_load_failed service=%s type=%s", name, type(exc).__name__)
            service.state = "failed"
