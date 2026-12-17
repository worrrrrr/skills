#!/usr/bin/env python3
"""Validate and append core distillation examples into a JSON store."""

import argparse
import datetime
import json
from pathlib import Path

REQUIRED_FIELDS = ("title", "core_value", "core_concept", "why", "what", "how", "focus")


def load_store(store_path: Path) -> list[dict]:
    if not store_path.exists():
        return []
    data = json.loads(store_path.read_text(encoding="utf-8"))
    if not isinstance(data, list):
        raise ValueError("Sample store root must be a JSON array.")
    return data


def validate_entry(entry: dict) -> list[str]:
    missing = [field for field in REQUIRED_FIELDS if not str(entry.get(field, "")).strip()]
    return missing


def add_entry(store_path: Path, entry: dict) -> dict:
    missing = validate_entry(entry)
    if missing:
        raise ValueError(f"Missing required fields: {', '.join(missing)}")
    items = load_store(store_path)
    record = {
        "id": len(items) + 1,
        "created_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        **{k: str(entry[k]).strip() for k in REQUIRED_FIELDS},
        "tags": [str(t).strip() for t in entry.get("tags", []) if str(t).strip()],
    }
    items.append(record)
    store_path.parent.mkdir(parents=True, exist_ok=True)
    store_path.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    return record


def main() -> None:
    parser = argparse.ArgumentParser(description="Manage saved examples for the core skill.")
    parser.add_argument("--store", required=True, help="Path to JSON sample store file")
    parser.add_argument("--input-json", help="Path to a JSON object representing one sample entry")
    args = parser.parse_args()

    store_path = Path(args.store)
    if args.input_json:
        raw = json.loads(Path(args.input_json).read_text(encoding="utf-8"))
        saved = add_entry(store_path, raw)
        print(json.dumps(saved, ensure_ascii=False, indent=2))
    else:
        items = load_store(store_path)
        print(json.dumps(items, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
