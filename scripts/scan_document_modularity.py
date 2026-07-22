#!/usr/bin/env python3
"""Document package boundary checks (WP-01 Phase 0+).

Enforces architectural rules from app/src/lib/document/ARCHITECTURE.md.
Allowlist shrinks as the store.ts refactor lands.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCUMENT_DIR = ROOT / "app" / "src" / "lib" / "document"

# R5 — only these may import documentAutosave / edges pack-unpack directly.
STORAGE_IMPL_ALLOWLIST = {
    DOCUMENT_DIR / "storage" / "browser.ts",
}

# R3 — document package must not import the store barrel.
STORE_IMPORT_RE = re.compile(
    r"""from\s+['"](?:\$lib/store|\.\./(?:\.\./)*store)['"]"""
)

# R4 — read API must stay mutation-free when it exists.
READ_FORBIDDEN_RE = [
    (re.compile(r"from\s+['\"].*document/mutations"), "imports mutations barrel"),
    (re.compile(r"from\s+['\"].*document/core['\"]"), "imports core writables"),
]

# R5 — direct persistence imports outside storage impl.
def _imports_module(text: str, module: str) -> bool:
    """True when a non-type import references module."""
    for line in text.splitlines():
        stripped = line.strip()
        if module not in stripped:
            continue
        if stripped.startswith("import type"):
            continue
        if " from " in stripped and module in stripped:
            return True
        if stripped.startswith("import ") and module in stripped:
            return True
    return False



def _rel(path: Path) -> str:
    try:
        return str(path.relative_to(ROOT))
    except ValueError:
        return str(path)


def scan_document_modularity() -> list[str]:
    errors: list[str] = []

    arch = DOCUMENT_DIR / "ARCHITECTURE.md"
    if not arch.is_file():
        errors.append("missing app/src/lib/document/ARCHITECTURE.md")

    if not DOCUMENT_DIR.is_dir():
        return errors

    for path in sorted(DOCUMENT_DIR.rglob("*.ts")):
        text = path.read_text()
        rel = _rel(path)

        if STORE_IMPORT_RE.search(text):
            errors.append(f"{rel}: R3 — imports store barrel")

        if path.name == "read.ts":
            for pattern, reason in READ_FORBIDDEN_RE:
                if pattern.search(text):
                    errors.append(f"{rel}: R4 — {reason}")

        if path not in STORAGE_IMPL_ALLOWLIST:
            if _imports_module(text, 'documentAutosave'):
                errors.append(f"{rel}: R5 — imports documentAutosave outside storage/browser.ts")
            if _imports_module(text, 'package/edges'):
                errors.append(f"{rel}: R5 — imports edges I/O outside storage/browser.ts")

    return errors


def main() -> int:
    errors = scan_document_modularity()
    if errors:
        for err in errors:
            print(f"[ERROR]: {err}")
        return 1
    print("[SUCCESS]: document modularity check passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
