import argparse
import json
from pathlib import Path

from backend.models import load_vision
from backend.vision import image_tensor
from .dataset import images, read_manifest
from .metrics import recognition
from .train import fingerprint


def evaluate(artifact, manifest, image_root, challenge_manifest, challenge_root):
    rows = read_manifest(manifest)
    originals = images(rows, image_root)
    metadata = json.loads((artifact / "model.json").read_text(encoding="utf-8"))
    if fingerprint(rows, originals) != metadata["manifest_sha256"]:
        raise ValueError("The manifest or its originals differ from the frozen training inventory.")
    prediction = load_vision(artifact, metadata)

    def measure(evaluation, index):
        return recognition([row["label"] for row in evaluation],
                           [prediction(image_tensor(index[row["id"]][0])) for row in evaluation])

    result = {"model_version": metadata["version"], "threshold": metadata["threshold"],
              "held_out": measure([row for row in rows if row["split"] == "test"], originals)}
    if challenge_manifest is not None:
        challenge = read_manifest(challenge_manifest)
        if any(row["split"] != "test" for row in challenge):
            raise ValueError("The independent challenge manifest must use the test split.")
        external = images(challenge, challenge_root)
        for field in ("id", "source_url", "duplicate_group"):
            if {row[field] for row in challenge} & {row[field] for row in rows}:
                raise ValueError(f"Challenge manifest overlaps the frozen inventory by {field}.")
        if {digest for _, digest in originals.values()} & {digest for _, digest in external.values()}:
            raise ValueError("Challenge photos duplicate frozen inventory originals.")
        result["challenge"] = measure(challenge, external)
    return result


def main():
    parser = argparse.ArgumentParser(description="Evaluate the locked vision threshold.")
    parser.add_argument("artifact", type=Path)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("image_root", type=Path)
    parser.add_argument("--challenge-manifest", type=Path)
    parser.add_argument("--challenge-root", type=Path)
    args = parser.parse_args()
    if bool(args.challenge_manifest) != bool(args.challenge_root):
        parser.error("Supply both challenge arguments.")
    print(json.dumps(evaluate(args.artifact, args.manifest, args.image_root, args.challenge_manifest,
                              args.challenge_root), indent=2))


if __name__ == "__main__":
    main()
