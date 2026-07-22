"""Load format version constants from data/format/version.json (WP-02 SOT)."""

from __future__ import annotations

import json
from pathlib import Path

_ROOT = Path(__file__).resolve().parent.parent
_VERSION_PATH = _ROOT / "data" / "format" / "version.json"


def load_format_versions() -> dict[str, str]:
    return json.loads(_VERSION_PATH.read_text(encoding="utf-8"))


_DATA = load_format_versions()

PACKAGE_VERSION: str = _DATA["packageVersion"]
PROGRAM_FORMAT_VERSION: str = _DATA["programFormatVersion"]
APP_VERSION: str = _DATA["appVersion"]
EXPORTED_BY_PACK: str = f"edges-pack/{APP_VERSION}"
