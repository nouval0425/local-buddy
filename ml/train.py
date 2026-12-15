import argparse
import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from backend.vision import CLASSES, PREPROCESSING, SHAPE, classify, image_tensor
from .dataset import counts, images, read_manifest
from .metrics import recognition

INITIAL_THRESHOLD = 0.80


def fingerprint(rows, originals):
    data = [(row, originals[row["id"]][1]) for row in sorted(rows, key=lambda row: row["id"])]
    return hashlib.sha256(json.dumps(data, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()


def labeled_images(rows, originals, split):
    for row in rows:
        if row["split"] == split:
            yield image_tensor(originals[row["id"]][0]), CLASSES.index(row["label"])


def calibrate(expected, scores):
    thresholds = {INITIAL_THRESHOLD, 0.0, 1.0}
    confidence_levels = sorted({0.0, 1.0, *(float(vector.max()) for vector in scores)})
    thresholds.update((lower + upper) / 2 for lower, upper in zip(confidence_levels, confidence_levels[1:]))

    def report(threshold):
        decisions = [classify(vector, threshold) for vector in scores]
        return recognition(expected, decisions)

    initial = report(INITIAL_THRESHOLD)
    results = [(threshold, report(threshold)) for threshold in thresholds]
    threshold, selected = max(results, key=lambda option: (
        option[1]["false_acceptance_rate"] <= 0.10,
        option[1]["macro_f1"] if option[1]["false_acceptance_rate"] <= 0.10 else -option[1]["false_acceptance_rate"],
        option[1]["accuracy"],
        -abs(option[0] - INITIAL_THRESHOLD),
        option[0],
    ))
    return threshold, {"initial": initial, "selected": selected}


def train(manifest: Path, root: Path, output: Path, epochs: int, smoke: bool):
    rows = read_manifest(manifest)
    original_counts = counts(rows)
    if epochs < 1 or any(count == 0 for split in original_counts.values() for count in split.values()):
        raise ValueError("Use at least one epoch and provide every class in all three splits.")
    if len(rows) < 350 and not smoke:
        raise ValueError(f"Baseline requires 350 unique originals. The manifest has {len(rows)}.")
    if output.exists():
        raise ValueError("Choose a new artifact directory.")
    originals = images(rows, root)
    from tensorflow import data, float32, int32, keras, TensorSpec

    keras.utils.set_random_seed(42)

    def dataset(split):
        count = sum(original_counts[split].values())
        result = data.Dataset.from_generator(
            lambda: labeled_images(rows, originals, split),
            output_signature=(TensorSpec(shape=SHAPE, dtype=float32), TensorSpec(shape=(), dtype=int32)),
        ).apply(data.experimental.assert_cardinality(count))
        if split == "train":
            result = result.shuffle(min(128, count), seed=42)
        return result.batch(16).prefetch(1)

    inputs = keras.Input(shape=SHAPE)
    augmented = keras.layers.RandomFlip("horizontal")(inputs)
    augmented = keras.layers.RandomRotation(0.04)(augmented)
    scaled = keras.layers.Rescaling(1.0 / 127.5, offset=-1)(augmented)
    backbone = keras.applications.MobileNetV2(input_shape=SHAPE, include_top=False,
                                             weights="imagenet", pooling="avg")
    backbone.trainable = False
    features = backbone(scaled, training=False)
    model = keras.Model(inputs, keras.layers.Dense(len(CLASSES), activation="softmax")(features))
    model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
    validation = dataset("validation")
    model.fit(dataset("train"), validation_data=validation, epochs=epochs, shuffle=False,
              callbacks=[keras.callbacks.EarlyStopping(patience=2, restore_best_weights=True)])
    scores = model.predict(validation, verbose=0)
    expected = [row["label"] for row in rows if row["split"] == "validation"]
    threshold, validation_metrics = calibrate(expected, scores)

    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as temporary:
        staging = Path(temporary)
        checkpoint = staging / "vision.keras"
        model.save(checkpoint)
        with checkpoint.open("rb") as checkpoint_file:
            weights_hash = hashlib.file_digest(checkpoint_file, "sha256").hexdigest()
        metadata = {
            "version": f"mobilenetv2-{'smoke' if smoke else 'baseline'}-{weights_hash[:12]}",
            "weights_sha256": weights_hash,
            "classes": list(CLASSES),
            "preprocessing": PREPROCESSING,
            "threshold": threshold,
            "manifest_sha256": fingerprint(rows, originals),
            "counts": original_counts,
            "validation": validation_metrics,
            "epochs_requested": epochs,
            "backbone": "MobileNetV2 ImageNet 1.0 224 no-top",
            "keras_version": keras.__version__,
        }
        (staging / "model.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
        staging.rename(output)
    print(json.dumps(metadata, indent=2))


def main():
    parser = argparse.ArgumentParser(description="Train and calibrate the MobileNetV2 vision artifact.")
    parser.add_argument("manifest", type=Path)
    parser.add_argument("image_root", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--epochs", type=int, default=10)
    parser.add_argument("--smoke", action="store_true")
    args = parser.parse_args()
    train(args.manifest, args.image_root, args.output, args.epochs, args.smoke)


if __name__ == "__main__":
    main()
