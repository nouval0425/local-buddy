"""Run from the repository root with python -B -m frontend.fixture_server."""
import json
import os
from pathlib import Path

import uvicorn

from backend.audio import SAMPLE_RATE
from backend.main import create_app
from backend.models import Service
from backend.vision import classify


def transcribe(samples, language):
    duration = len(samples) / SAMPLE_RATE
    print(f"Decoded {language} recording: {duration:.3f} seconds", flush=True)
    return fixtures[f"process_{language}"]["transcript"]


if __name__ == "__main__":
    fixtures = json.loads((Path(__file__).parent / "app/fixtures.json").read_text(encoding="utf8"))
    os.environ["LOCAL_BUDDY_ORIGINS"] = "http://127.0.0.1:3100"
    services = {
        "vision": Service("ready", "fixture-only", lambda _: classify((0.9, 0.05, 0.05), 0.8)),
        "transcription": Service("ready", "fixture-only", transcribe),
        "translate_en_id": Service("ready", "fixture-only", lambda _: fixtures["process_en"]["translated_text"]),
        "translate_id_en": Service("ready", "fixture-only", lambda _: fixtures["process_id"]["translated_text"]),
    }
    uvicorn.run(create_app(services=services), host="127.0.0.1", port=8100, access_log=False)
