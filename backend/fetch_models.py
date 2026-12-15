import argparse
import json
import re
import shutil
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen

from .models import MODEL_ROOT
from .vision import CLIP_REPO, CLIP_REVISION

MARIAN_FILES = ("config.json", "generation_config.json", "pytorch_model.bin",
                "source.spm", "target.spm", "tokenizer_config.json", "vocab.json")
SOURCES = {
    "vision": (CLIP_REPO, "mit", None, (
        "config.json", "merges.txt", "preprocessor_config.json", "special_tokens_map.json",
        "tokenizer.json", "tokenizer_config.json", "vocab.json", "pytorch_model.bin",
    )),
    "transcription": ("Systran/faster-whisper-base", "mit", None,
                      ("config.json", "model.bin", "tokenizer.json", "vocabulary.txt")),
    "translate_en_id": ("Helsinki-NLP/opus-mt-en-id", "apache-2.0", ["en", "id"], MARIAN_FILES),
    "translate_id_en": ("Helsinki-NLP/opus-mt-id-en", "apache-2.0", ["id", "en"], MARIAN_FILES),
}
REVISIONS = {
    "vision": CLIP_REVISION,
    "transcription": "ebe41f70d5b6dfa9166e2c581c45c9c0cfc57b66",
    "translate_en_id": "6e4c52d61a6b16fe3509b0267cbfec65011b860b",
    "translate_id_en": "9a7f1b0d0dfe0a92ba691030b01d6f23f966e7ec",
}


def get(url):
    return urlopen(Request(url, headers={"User-Agent": "Local-Buddy/0.1"}), timeout=60)


def fetch(name, root, revision):
    repo, license_id, languages, files = SOURCES[name]
    revision = revision or REVISIONS[name]
    if name == "vision" and revision != CLIP_REVISION:
        raise ValueError("Use the supported CLIP revision.")
    if not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise ValueError("Provide a complete commit hash.")
    version = f"{repo}@{revision}"
    directory = root / name
    directory.mkdir(parents=True, exist_ok=True)
    state_file = directory / "model.json"
    if state_file.exists():
        installed = json.loads(state_file.read_text(encoding="utf-8"))
        if installed["version"] != version:
            raise ValueError(f"{name} already has a different revision. Choose another model directory.")
        if all((directory / file).is_file() for file in files):
            print(version, flush=True)
            return
    for file in files:
        target = directory / file
        partial = target.with_suffix(target.suffix + ".download")
        try:
            with get(f"https://huggingface.co/{repo}/resolve/{revision}/{file}") as response:
                with partial.open("wb") as output:
                    shutil.copyfileobj(response, output)
                expected = response.headers.get("Content-Length")
            if partial.stat().st_size == 0 or (expected is not None and partial.stat().st_size != int(expected)):
                raise ValueError(f"Incomplete download: {file}")
            partial.replace(target)
        finally:
            partial.unlink(missing_ok=True)
    partial_state = directory / "model.json.download"
    partial_state.write_text(json.dumps({
        "version": version, "license": license_id, "languages": languages,
        "source_url": f"https://huggingface.co/{repo}/tree/{revision}",
    }, indent=2) + "\n", encoding="utf-8")
    partial_state.replace(state_file)
    print(version, flush=True)


def main():
    parser = argparse.ArgumentParser(description="Download official model revisions for offline inference.")
    parser.add_argument("service", choices=["all", *SOURCES])
    parser.add_argument("--revision")
    parser.add_argument("--model-root", type=Path, default=MODEL_ROOT)
    args = parser.parse_args()
    if args.revision and args.service == "all":
        parser.error("--revision requires a single service")
    selected = list(SOURCES) if args.service == "all" else [args.service]
    if args.service == "all" and (args.model_root / "vision" / "vision.keras").exists():
        selected.remove("vision")
    with ThreadPoolExecutor(max_workers=len(selected)) as pool:
        futures = [pool.submit(fetch, name, args.model_root, args.revision) for name in selected]
        for future in futures:
            future.result()


if __name__ == "__main__":
    main()
