#!/usr/bin/env python3
"""Smoke: Bézier path anchor preservation — TypeScript golden cases."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"


def main() -> int:
    proc = subprocess.run(
        ["npx", "vite-node", "scripts/path-preserve-test.ts"],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        print(proc.stderr or proc.stdout)
        return 1
    print(proc.stdout.strip())
    return 0


if __name__ == "__main__":
    sys.exit(main())
