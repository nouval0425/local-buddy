import re
from collections import Counter

from backend.vision import CLASSES


def recognition(expected, decisions):
    predicted = [decision["label"] if decision["accepted"] else "unknown" for decision in decisions]
    pairs = Counter(zip(expected, predicted, strict=True))
    size = sum(pairs.values())
    if not size:
        raise ValueError("Recognition evaluation requires images.")
    per_class = {}
    for label in CLASSES:
        tp = pairs[label, label]
        support = sum(pairs[label, other] for other in CLASSES)
        predictions = sum(pairs[other, label] for other in CLASSES)
        precision = tp / predictions if predictions else 0.0
        recall = tp / support if support else 0.0
        per_class[label] = {"precision": precision, "recall": recall,
                            "f1": 2 * tp / (support + predictions) if support + predictions else 0.0,
                            "support": support}
    negatives = per_class["unknown"]["support"]
    false_accepts = sum(pairs["unknown", label] for label in CLASSES if label != "unknown")
    return {
        "images": size,
        "classes": list(CLASSES),
        "confusion_matrix": [[pairs[expected, predicted] for predicted in CLASSES] for expected in CLASSES],
        "per_class": per_class,
        "accuracy": sum(pairs[label, label] for label in CLASSES) / size,
        "macro_f1": sum(result["f1"] for result in per_class.values()) / len(CLASSES),
        "false_acceptances": false_accepts,
        "negative_images": negatives,
        "false_acceptance_rate": false_accepts / negatives if negatives else None,
    }


def word_errors(reference, transcript):
    expected = re.findall(r"\w+", reference.casefold())
    actual = re.findall(r"\w+", transcript.casefold())
    previous = list(range(len(actual) + 1))
    for position, reference_word in enumerate(expected, 1):
        current = [position]
        for column, word in enumerate(actual, 1):
            current.append(min(current[-1] + 1, previous[column] + 1,
                               previous[column - 1] + (word != reference_word)))
        previous = current
    return previous[-1], len(expected)
