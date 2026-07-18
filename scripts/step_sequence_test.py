#!/usr/bin/env python3
"""StSq level derivation — Python ↔ TypeScript parity."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"

sys.path.insert(0, str(ROOT / "scripts"))

from step_sequence import GOLDEN_SEQ, assess_stsq_level  # noqa: E402


def main() -> int:
    failed = 0
    golden = assess_stsq_level(GOLDEN_SEQ)
    if golden.difficult_count != 11:
        print(f"[FAIL] golden difficult count {golden.difficult_count} != 11")
        failed += 1
    if golden.level != "4":
        print(f"[FAIL] golden level {golden.level} != 4")
        failed += 1
    if golden.code != "StSq4":
        print(f"[FAIL] golden code {golden.code} != StSq4")
        failed += 1

    basic = assess_stsq_level([("Br", "L", "FO", "CCW"), ("Mo", "R", "FI", "CW")])
    if basic.level != "B" or basic.code != "StSqB":
        print(f"[FAIL] basic level {basic.code}")
        failed += 1

    proc = subprocess.run(
        ["npx", "vite-node", "scripts/step-sequence-test.ts"],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        print(proc.stderr or proc.stdout)
        return 1
    print(proc.stdout.strip())

    if failed:
        return 1
    print("[OK]: step sequence parity passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
