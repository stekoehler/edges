#!/usr/bin/env python3
"""Rinkside RS-0 — enforce read-only import boundary on commercial shell."""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RINKSIDE_DIRS = (
    ROOT / "app" / "rinkside",
    ROOT / "app" / "src" / "rinkside",
)

FORBIDDEN_PATTERNS = [
    (re.compile(r"document/mutations"), "imports document mutations barrel"),
    (re.compile(r"document/core['\"]"), "imports document core writables"),
    (re.compile(r"\$lib/store"), "imports Studio store barrel"),
    (re.compile(r"updateProgram\s*\("), "calls updateProgram directly"),
]

ALLOWED_READ_HINTS = (
    "document/read",
    "../src/lib/document/read",
    "../../document/read",
)


def _rel(path: Path) -> str:
    try:
        return str(path.relative_to(ROOT))
    except ValueError:
        return str(path)


def scan_rinkside_imports() -> list[str]:
    errors: list[str] = []
    for base in RINKSIDE_DIRS:
        if not base.is_dir():
            continue
        for path in sorted(base.rglob("*")):
            if path.suffix not in {".ts", ".svelte"}:
                continue
            text = path.read_text(encoding="utf-8")
            rel = _rel(path)
            for pattern, reason in FORBIDDEN_PATTERNS:
                if pattern.search(text):
                    errors.append(f"{rel}: Rinkside boundary — {reason}")
    return errors


def main() -> int:
    errors = scan_rinkside_imports()
    if errors:
        for err in errors:
            print(f"[ERROR]: {err}")
        return 1
    print("[SUCCESS]: rinkside import boundary check passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
