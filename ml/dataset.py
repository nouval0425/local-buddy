import argparse
import csv
import hashlib
import random
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlparse

from backend.vision import CLASSES

FIELDS = ("id", "label", "creator", "source_url", "license", "attribution", "duplicate_group", "split", "file")
SPLITS = {"train": 0.70, "validation": 0.15, "test": 0.15}


def read_manifest(path: Path, *, assigned: bool = True) -> list[dict]:
    with path.open(encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        if tuple(reader.fieldnames or ()) != FIELDS:
            raise ValueError("Invalid manifest columns")
        rows = [dict(row) for row in reader]
    seen = {field: set() for field in ("id", "file")}
    groups = defaultdict(set)
    for line, row in enumerate(rows, 2):
        required = set(FIELDS) - (set() if assigned else {"split"})
        if None in row or any(value is None for value in row.values()) or any(
            not row[field].strip() for field in required
        ):
            raise ValueError(f"Missing metadata on manifest line {line}")
        row.update({key: value.strip() for key, value in row.items()})
        url = urlparse(row["source_url"])
        file = Path(row["file"])
        if (row["label"] not in CLASSES or url.scheme != "https" or not url.hostname
                or file.is_absolute() or file.drive or ".." in file.parts):
            raise ValueError(f"Invalid class, HTTPS source or relative path on line {line}")
        for field, values in seen.items():
            if row[field].casefold() in values:
                raise ValueError(f"Duplicate {field} on manifest line {line}")
            values.add(row[field].casefold())
        if row["split"]:
            if row["split"] not in SPLITS:
                raise ValueError(f"Invalid split on manifest line {line}")
            groups[row["duplicate_group"]].add(row["split"])
    if any(len(splits) > 1 for splits in groups.values()):
        raise ValueError("A duplicate group crosses splits.")
    return rows


def assign_splits(rows: list[dict], seed: int) -> list[dict]:
    groups = defaultdict(list)
    for row in rows:
        groups[row["duplicate_group"]].append(dict(row))
    totals = Counter(row["label"] for row in rows)
    counts = {split: Counter() for split in SPLITS}
    pending = []
    for group_id, group in sorted(groups.items()):
        existing = {row["split"] for row in group if row["split"]}
        composition = Counter(row["label"] for row in group)
        if existing:
            split, = existing
            counts[split].update(composition)
            for row in group:
                row["split"] = split
        else:
            pending.append((group_id, composition))
    random.Random(seed).shuffle(pending)
    for group_id, composition in sorted(pending, key=lambda item: -sum(item[1].values())):
        def added_error(split):
            return sum(
                ((counts[split][label] + count - totals[label] * SPLITS[split]) ** 2
                 - (counts[split][label] - totals[label] * SPLITS[split]) ** 2) / totals[label]
                for label, count in composition.items()
            )

        split = min(SPLITS, key=added_error)
        counts[split].update(composition)
        for row in groups[group_id]:
            row["split"] = split
    return sorted((row for group in groups.values() for row in group), key=lambda row: row["id"])


def images(rows: list[dict], root: Path) -> dict[str, tuple[Path, str]]:
    root = root.resolve()
    indexed = {}
    contents = set()
    for row in rows:
        path = (root / row["file"]).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            raise ValueError(f"Original outside image root or missing for {row['id']}")
        with path.open("rb") as source:
            digest = hashlib.file_digest(source, "sha256").hexdigest()
        if digest in contents:
            raise ValueError(f"An identical original is counted twice: {row['id']}")
        contents.add(digest)
        indexed[row["id"]] = (path, digest)
    return indexed


def counts(rows: list[dict]) -> dict:
    table = Counter((row["split"], row["label"]) for row in rows)
    return {split: {label: table[split, label] for label in CLASSES} for split in SPLITS}


def main():
    parser = argparse.ArgumentParser(description="Assign isolated 70/15/15 split groups and report original counts.")
    parser.add_argument("manifest", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    rows = assign_splits(read_manifest(args.manifest, assigned=False), args.seed)
    with args.output.open("x", encoding="utf-8", newline="") as target:
        writer = csv.DictWriter(target, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    print(counts(rows))


if __name__ == "__main__":
    main()
