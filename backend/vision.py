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
