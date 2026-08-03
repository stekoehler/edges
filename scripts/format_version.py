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


def compare_format_versions(a: str, b: str) -> int:
    """Dotted-integer version compare, mirrors app/src/lib/package/formatVersion.ts."""

    def parse(v: str) -> list[int]:
        parts = []
        for part in v.split("."):
            try:
                parts.append(int(part))
            except ValueError:
                parts.append(0)
        return parts

    av, bv = parse(a), parse(b)
    for i in range(max(len(av), len(bv))):
        x = av[i] if i < len(av) else 0
        y = bv[i] if i < len(bv) else 0
        if x != y:
            return x - y
    return 0
EXPORTED_BY_PACK: str = f"edges-pack/{APP_VERSION}"
