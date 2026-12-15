import argparse
import csv
import ctypes
import json
import platform
from collections import defaultdict
from importlib.metadata import version
from pathlib import Path
from time import perf_counter, sleep

from fastapi.testclient import TestClient

from ml.metrics import word_errors
from .main import create_app, elapsed
from .models import MODEL_ROOT


def peak_rss_bytes():
    if platform.system() != "Windows":
        import resource

        rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        return rss if platform.system() == "Darwin" else rss * 1024

    class ProcessMemory(ctypes.Structure):
        _fields_ = [("size", ctypes.c_ulong), ("page_faults", ctypes.c_ulong)] + [
            (field, ctypes.c_size_t) for field in (
                "peak_working_set", "working_set", "peak_paged", "paged", "peak_nonpaged",
                "nonpaged", "pagefile", "peak_pagefile",
            )
        ]

    info = ProcessMemory()
    info.size = ctypes.sizeof(info)
    current_process = ctypes.windll.kernel32.GetCurrentProcess
    current_process.restype = ctypes.c_void_p
    get_memory = ctypes.windll.psapi.GetProcessMemoryInfo
    get_memory.argtypes = (ctypes.c_void_p, ctypes.POINTER(ProcessMemory), ctypes.c_ulong)
    if not get_memory(current_process(), ctypes.byref(info), info.size):
        raise ctypes.WinError()
    return info.peak_working_set


def benchmark(model_root, speech_manifest, speech_root, photos, repetitions):
    with speech_manifest.open(encoding="utf-8-sig", newline="") as source:
        recordings = list(csv.DictReader(source))
    if {row["source_language"] for row in recordings} != {"en", "id"} or repetitions < 1:
        raise ValueError("Use recordings from both languages and at least one warm repetition.")
    report = {
        "platform": platform.platform(),
        "python": platform.python_version(),
        "versions": {package: version(package) for package in (
            "fastapi", "uvicorn", "av", "faster-whisper", "ctranslate2", "transformers", "torch", "tensorflow",
        )},
        "vision": [],
        "talk": [],
    }
    totals = defaultdict(lambda: {"errors": 0, "reference_words": 0, "samples": 0, "failures": 0})
    with TestClient(create_app(model_root=model_root)) as client:
        start = perf_counter()
        readiness = client.get("/api/v1/status").json()["services"]
        while any(service["state"] == "loading" for service in readiness.values()):
            if perf_counter() - start > 180:
                raise TimeoutError("Model readiness took more than 180 seconds.")
            sleep(0.1)
            readiness = client.get("/api/v1/status").json()["services"]
        report.update(services=readiness, preload_ms=elapsed(start))
        for photo in photos:
            data = photo.read_bytes()
            for attempt in range(repetitions + 1):
                start = perf_counter()
                response = client.post("/api/v1/vision/predict", files={"image": (photo.name, data)})
                body = response.json()
                report["vision"].append({
                    "file": photo.name, "attempt": attempt, "round_trip_ms": elapsed(start),
                    "status": response.status_code, "accepted": body.get("accepted"),
                    "label": body.get("label"), "inference_ms": body.get("inference_ms"),
                    "error": body.get("error", {}).get("code"),
                })
        for recording in recordings:
            language = recording["source_language"]
            filename = recording["file"]
            data = (speech_root / filename).read_bytes()
            for attempt in range(repetitions + 1):
                start = perf_counter()
                response = client.post("/api/v1/talk/process", data={"source_language": language},
                                       files={"audio": (Path(filename).name, data)})
                duration = elapsed(start)
                body = response.json()
                error = body.get("error", {})
                transcript = body.get("transcript", error.get("transcript", ""))
                errors, words = word_errors(recording["reference"], transcript)
                if attempt == 0:
                    totals[language]["errors"] += errors
                    totals[language]["reference_words"] += words
                    totals[language]["samples"] += 1
                    totals[language]["failures"] += response.status_code != 200
                report["talk"].append({
                    "file": Path(filename).name, "source_language": language, "attempt": attempt,
                    "status": response.status_code, "round_trip_ms": duration, "error": error.get("code"),
                    "transcription_ms": body.get("transcription_ms"), "translation_ms": body.get("translation_ms"),
                })
        report["peak_rss_bytes"] = peak_rss_bytes()
    report["wer"] = {
        language: {**counts, "rate": counts["errors"] / counts["reference_words"] if counts["reference_words"] else None}
        for language, counts in totals.items()
    }
    return report


def main():
    parser = argparse.ArgumentParser(description="Measure local model readiness, API latency and per-language WER.")
    parser.add_argument("speech_manifest", type=Path)
    parser.add_argument("speech_root", type=Path)
    parser.add_argument("--model-root", type=Path, default=MODEL_ROOT)
    parser.add_argument("--photo", type=Path, action="append", default=[])
    parser.add_argument("--repetitions", type=int, default=3)
    args = parser.parse_args()
    print(json.dumps(benchmark(args.model_root, args.speech_manifest, args.speech_root, args.photo,
                               args.repetitions), indent=2))


if __name__ == "__main__":
    main()
