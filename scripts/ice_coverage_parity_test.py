#!/usr/bin/env python3
"""Parity: ice coverage stretch index — Python vs TypeScript on scratch fixture."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from ice_coverage import compute_ice_coverage
from paths import FIXTURES

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
FIXTURE = FIXTURES / "scratch.coach-built.json"


def typescript_result() -> dict:
    proc = subprocess.run(
        ["npx", "vite-node", "scripts/ice-coverage-parity.ts", str(FIXTURE)],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr or proc.stdout)
    return json.loads(proc.stdout)


def main() -> int:
    doc = json.loads(FIXTURE.read_text())
    py = compute_ice_coverage(doc.get("events") or [])
    if not py:
        print("[ERROR]: Python ice coverage returned null")
        return 1

    try:
        ts = typescript_result()
    except RuntimeError as exc:
        print(f"[ERROR]: {exc}")
        return 1

    errors: list[str] = []
    for key in ("stretchIndex", "touchFraction", "balanceScore"):
        pv, tv = py[key], ts[key]
        if key == "stretchIndex":
            if pv != tv:
                errors.append(f"{key}: python={pv} ts={tv}")
        elif abs(pv - tv) > 0.02:
            errors.append(f"{key}: python={pv:.4f} ts={tv:.4f}")

    if errors:
        print("[ERROR]: ice coverage parity failed")
        for e in errors:
            print(f"  - {e}")
        return 1

    print(f"[OK]: ice coverage parity stretchIndex={py['stretchIndex']} touch={py['touchFraction']:.3f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
