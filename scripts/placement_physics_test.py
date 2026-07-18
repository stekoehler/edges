#!/usr/bin/env python3
"""Smoke: placement physics hints — TypeScript golden cases + Python combo filter."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"

sys.path.insert(0, str(ROOT / "scripts"))

from placement_physics import combo_internal_legs_valid  # noqa: E402


def main() -> int:
    failed = 0
    if combo_internal_legs_valid("2F+2F"):
        print("[FAIL] 2F+2F must be invalid")
        failed += 1
    if combo_internal_legs_valid("2F+2Lz"):
        print("[FAIL] 2F+2Lz must be invalid")
        failed += 1
    if not combo_internal_legs_valid("2Lz+2T"):
        print("[FAIL] 2Lz+2T must be valid")
        failed += 1

    proc = subprocess.run(
        ["npx", "vite-node", "scripts/placement-physics-test.ts"],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        print(proc.stderr or proc.stdout)
        return 1
    print(proc.stdout.strip())
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
