"""Offline schema validation with the official snapshot included in docs."""

import json
from pathlib import Path

import jsonschema

root = Path(__file__).resolve().parents[1]
schema = json.loads((root / "docs/vercel-schema.json").read_text(encoding="utf-8"))
for file in [root / "vercel.json", root / "frontend/vercel.json"]:
    jsonschema.Draft4Validator(schema).validate(
        json.loads(file.read_text(encoding="utf-8"))
    )
    print(f"{file.relative_to(root)}: VALID")
