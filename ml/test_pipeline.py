import tempfile
import unittest
from pathlib import Path

import numpy as np

from backend.vision import CLASSES, classify
from .dataset import assign_splits, counts, images
from .metrics import recognition, word_errors
from .train import calibrate, fingerprint


class PipelineTests(unittest.TestCase):
    def test_group_split_stays_frozen_and_reproducible(self):
        rows = [
            {"id": f"{index}-{label}", "label": label, "duplicate_group": str(index),
             "split": "test" if index == 0 and label == CLASSES[0] else ""}
            for index in range(20) for label in CLASSES
        ]
        assigned = assign_splits(rows, seed=42)
        self.assertEqual(assigned, assign_splits(list(reversed(rows)), seed=42))
        self.assertEqual(counts(assigned), {
            "train": dict.fromkeys(CLASSES, 14),
            "validation": dict.fromkeys(CLASSES, 3),
            "test": dict.fromkeys(CLASSES, 3),
        })
        self.assertTrue(all(row["split"] == "test" for row in assigned if row["duplicate_group"] == "0"))
        self.assertEqual(len({(row["duplicate_group"], row["split"]) for row in assigned}), 20)

    def test_original_digest_rejects_duplicate_and_detects_changes(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            rows = [{"id": file, "file": file} for file in ("a.jpg", "b.jpg")]
            for row in rows:
                (root / row["file"]).write_bytes(b"same")
            with self.assertRaisesRegex(ValueError, "counted twice"):
                images(rows, root)
            (root / "b.jpg").write_bytes(b"other")
            first = fingerprint(rows, images(rows, root))
            (root / "b.jpg").write_bytes(b"changed")
            self.assertNotEqual(first, fingerprint(rows, images(rows, root)))

    def test_calibration_rejects_negative_and_evaluates_unknown(self):
        scores = np.asarray([[0.95, 0.04, 0.01], [0.04, 0.92, 0.04], [0.85, 0.10, 0.05]])
        threshold, reports = calibrate(list(CLASSES), scores)
        self.assertGreater(threshold, 0.85)
        self.assertEqual(reports["initial"]["false_acceptances"], 1)
        self.assertEqual(reports["selected"]["accuracy"], 1)
        self.assertEqual(reports["selected"]["negative_images"], 1)
        report = recognition(list(CLASSES), [classify(score, threshold) for score in scores])
        self.assertEqual(report["confusion_matrix"], [[1, 0, 0], [0, 1, 0], [0, 0, 1]])

    def test_word_error_counts(self):
        self.assertEqual(word_errors("Selamat pagi, Bu!", "Selamat siang"), (2, 3))
        self.assertEqual(word_errors("Hello", "hello there"), (1, 1))
        self.assertEqual(word_errors("Good morning", ""), (2, 2))
