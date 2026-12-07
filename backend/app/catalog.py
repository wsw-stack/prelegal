"""The documents prelegal can draft, read from templates/catalog.json."""

import json
from dataclasses import dataclass
from functools import lru_cache

from app import config

NDA_ID = "mutual-nda"


@dataclass(frozen=True)
class Document:
    id: str
    name: str
    description: str
    variables: tuple[str, ...]


@lru_cache
def load_catalog() -> dict[str, Document]:
    raw = json.loads((config.TEMPLATES_DIR / "catalog.json").read_text(encoding="utf-8"))
    return {
        t["id"]: Document(t["id"], t["name"], t["description"], tuple(t["variables"]))
        for t in raw["templates"]
    }
