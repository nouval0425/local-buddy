from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

CLASSES = ("lawang_sewu", "batik_canting_activity", "unknown")
CULTURE_IDS = {"lawang_sewu": "lawang-sewu", "batik_canting_activity": "batik-making"}
SHAPE = (224, 224, 3)
PREPROCESSING = "rgb_224_bilinear_v1"
FORMATS = ("JPEG", "PNG", "WEBP")
MAX_PIXELS = 25_000_000
CLIP_REPO = "openai/clip-vit-base-patch32"
CLIP_REVISION = "3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268"
CLIP_SHA256 = "a63082132ba4f97a80bea76823f544493bffa8082296d62d71581a4feff1576f"
CLIP_THRESHOLDS = {"lawang_sewu": 0.93, "batik_canting_activity": 0.75}
CLIP_PROMPTS = {
    "lawang_sewu": ("a photo of the Lawang Sewu building in Semarang, Indonesia",),
    "batik_canting_activity": (
        "a close up photo of a person making batik, drawing with a canting on fabric by hand",
        "a photo of a traditional batik artisan painting wax onto cloth",
        "a close up of an Indonesian batik artist using a tjanting tool",
    ),
    "unknown": (
        "a photo of a different building or landmark",
        "a photo of a church or mosque",
        "a finished batik cloth with a repeating pattern",
        "a traditional Indonesian batik motif printed on fabric",
        "a collection of unused batik tools on a table",
        "a person using a block stamp to print batik",
        "a photo of an unrelated object or person",
        "a photo of scenery",
        "a photo of the inside of a building",
        "a photo of a hallway with arches and doors inside a historic building",
    ),
}


def classify_clip(probabilities: np.ndarray) -> dict:
    if probabilities.shape != (sum(map(len, CLIP_PROMPTS.values())),) or np.any(probabilities < 0):
        raise ValueError("Unexpected CLIP probabilities")
    scores = []
    start = 0
    for label in CLASSES:
        end = start + len(CLIP_PROMPTS[label])
        scores.append(probabilities[start:end].sum())
        start = end
    best = CLASSES[np.argmax(scores)]
    return classify(np.array(scores), CLIP_THRESHOLDS.get(best, 1.0))


def image_tensor(source: bytes | Path) -> np.ndarray:
    with Image.open(BytesIO(source) if isinstance(source, bytes) else source, formats=FORMATS) as image:
        if min(image.size) < 16 or image.width * image.height > MAX_PIXELS or getattr(image, "is_animated", False):
            raise ValueError("Unsupported image dimensions or animation")
        image.load()
        oriented = ImageOps.exif_transpose(image)
        resized = oriented.convert("RGB").resize(SHAPE[:2], Image.Resampling.BILINEAR)
        return np.asarray(resized, dtype=np.float32)


def classify(scores: np.ndarray, threshold: float) -> dict:
    scores = np.asarray(scores)
    if scores.shape != (len(CLASSES),) or not np.isfinite(scores).all():
        raise ValueError("Unexpected vision scores")
    if np.any((scores < 0) | (scores > 1)) or not np.isclose(scores.sum(), 1):
        raise ValueError("Expected vision probabilities")
    best = int(scores.argmax())
    label = CLASSES[best]
    confidence = float(scores[best])
    reason = None
    if label == "unknown":
        reason = "unknown"
    elif confidence < threshold:
        reason = "below_threshold"
    return {
        "accepted": reason is None,
        "label": label,
        "culture_id": CULTURE_IDS[label] if reason is None else None,
        "rejection_reason": reason,
        "confidence": confidence,
    }
