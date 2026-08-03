#!/usr/bin/env python3
"""Rinkside RS-0/RS-1 — enforce read-only import boundary on commercial shell."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RINKSIDE_DIRS = (
    ROOT / "app" / "rinkside",
    ROOT / "app" / "src" / "rinkside",
)
AGPL_LIB = ROOT / "app" / "src" / "lib"
AGPL_LIB_EXCLUDE = ROOT / "app" / "src" / "lib" / "rinkside"

# Forbidden in Rinkside commercial modules (granular — subscribe/lifecycle allowed).
FORBIDDEN_PATTERNS = [
    (re.compile(r"document/mutations"), "imports document mutations barrel"),
    (re.compile(r"document/core['\"]"), "imports document core directly (use document/subscribe)"),
    (re.compile(r"\$lib/store"), "imports Studio store barrel"),
    (re.compile(r"\bupdateProgram\s*\("), "calls updateProgram directly"),
    (re.compile(r"\bsetPackage\s*\("), "calls setPackage directly"),
    (re.compile(r"\bprogram\.set\s*\("), "writes program store directly"),
    (re.compile(r"\bprogram\.update\s*\("), "writes program store directly"),
    (re.compile(r"\bcurrentTime\.set\s*\("), "writes transport playhead directly"),
    (re.compile(r"\bisPlaying\.set\s*\("), "writes transport playing state directly"),
    (re.compile(r"\bsetProgramTitle\s*\("), "calls setProgramTitle directly"),
    (re.compile(r"\bsetProgramNotes\s*\("), "calls setProgramNotes directly"),
    (re.compile(r"\bupdateProgramContext\s*\("), "calls updateProgramContext directly"),
    (re.compile(r"\bsetProgramSegment\s*\("), "calls setProgramSegment directly"),
    (re.compile(r"\bbeginSpatialEdit\s*\("), "calls beginSpatialEdit directly"),
    (re.compile(r"\bapplyDocumentUndo\s*\("), "calls applyDocumentUndo directly"),
    (re.compile(r"\bapplyDocumentRedo\s*\("), "calls applyDocumentRedo directly"),
    (re.compile(r"\baddAnnotation\s*\("), "calls addAnnotation directly"),
    (re.compile(r"\bupdateAnnotation\s*\("), "calls updateAnnotation directly"),
    (re.compile(r"\bdeleteAnnotation\s*\("), "calls deleteAnnotation directly"),
]

# AGPL core must not import commercial Rinkside modules.
COMMERCIAL_IMPORT_RE = re.compile(
    r"""from\s+['"](?:\$lib/rinkside|\.\./(?:\.\./)*rinkside|(?:\.\./)+src/rinkside)"""
)


def _rel(path: Path) -> str:
    try:
        return str(path.relative_to(ROOT))
    except ValueError:
        return str(path)


def _rinkside_source_files() -> list[Path]:
    """Shipped Rinkside source only — excludes `*.spec.ts` vitest component-test harnesses.

    Those tests mount a real Rinkside component and must seed the shared `program`/`currentTime`
    stores directly to set up document state, the same way the vite-node `scripts/*-test.ts`
    suite already does for Rinkside (that suite lives outside RINKSIDE_DIRS entirely, so it never
    needed this exclusion). `*.spec.ts` never ships; the R4 boundary applies to actual runtime
    code, not to how a test constructs its fixture.
    """
    files: list[Path] = []
    for base in RINKSIDE_DIRS:
        if not base.is_dir():
            continue
        for path in sorted(base.rglob("*")):
            if path.suffix in {".ts", ".svelte"} and not path.name.endswith(".spec.ts"):
                files.append(path)
    return files


def scan_rinkside_imports() -> list[str]:
    errors: list[str] = []
    for path in _rinkside_source_files():
        text = path.read_text(encoding="utf-8")
        rel = _rel(path)
        for pattern, reason in FORBIDDEN_PATTERNS:
            if pattern.search(text):
                errors.append(f"{rel}: Rinkside boundary — {reason}")
    errors.extend(scan_agpl_rinkside_reverse())
    return errors


def scan_agpl_rinkside_reverse() -> list[str]:
    """AGPL shared core must not import commercial Rinkside modules."""
    errors: list[str] = []
    if not AGPL_LIB.is_dir():
        return errors
    for path in sorted(AGPL_LIB.rglob("*")):
        if path.suffix not in {".ts", ".svelte"}:
            continue
        if AGPL_LIB_EXCLUDE in path.parents or path.parent == AGPL_LIB_EXCLUDE:
            continue
        text = path.read_text(encoding="utf-8")
        if COMMERCIAL_IMPORT_RE.search(text):
            errors.append(f"{_rel(path)}: AGPL boundary — imports commercial Rinkside module")
    return errors


def run_self_test() -> list[str]:
    """Inject a forbidden import, assert scanner fails, then clean up."""
    errors: list[str] = []
    probe_dir = ROOT / "app" / "rinkside" / ".ci-probe"
    probe_file = probe_dir / "_boundary_probe.ts"
    try:
        probe_dir.mkdir(parents=True, exist_ok=True)
        probe_file.write_text(
            "import { updateProgram } from '../src/lib/document/mutations'\n",
            encoding="utf-8",
        )
        violations = scan_rinkside_imports()
        if not violations:
            errors.append("self-test: expected violation for mutations import, scanner passed")
        elif not any("mutations" in v for v in violations):
            errors.append(f"self-test: unexpected violation message: {violations}")
    finally:
        if probe_file.is_file():
            probe_file.unlink()
        if probe_dir.is_dir() and not any(probe_dir.iterdir()):
            probe_dir.rmdir()
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Rinkside commercial import boundary checks")
    parser.add_argument(
        "--self-test",
        action="store_true",
        help="Inject a forbidden import and verify the scanner fails closed",
    )
    args = parser.parse_args()

    errors: list[str] = []
    if args.self_test:
        errors.extend(run_self_test())
    else:
        errors.extend(scan_rinkside_imports())
        errors.extend(scan_agpl_rinkside_reverse())

    if errors:
        for err in errors:
            print(f"[ERROR]: {err}")
        return 1
    label = "rinkside import boundary self-test passed" if args.self_test else "rinkside import boundary check passed"
    print(f"[SUCCESS]: {label}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
