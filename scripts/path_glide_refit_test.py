#!/usr/bin/env python3
"""CI wrapper for path glide refit tests."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"


def main() -> int:
    result = subprocess.run(
        ["npx", "vite-node", "scripts/path-glide-refit-test.ts"],
        cwd=APP,
        check=False,
    )
    return result.returncode


if __name__ == "__main__":
    sys.exit(main())
