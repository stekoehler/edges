#!/usr/bin/env python3
"""Parity: ice coverage stretch index — Python vs TypeScript on program fixtures."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from data_loader import load_profile_for_document
from ice_coverage import compute_ice_coverage
from paths import FIXTURES

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
FIXTURES_TO_TEST = [
    FIXTURES / "scratch.coach-built.json",
    FIXTURES / "example.junior-ladies-sp.json",
]


def typescript_result(fixture: Path) -> dict:
    proc = subprocess.run(
        ["npx", "vite-node", "scripts/ice-coverage-parity.ts", str(fixture)],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr or proc.stdout)
    return json.loads(proc.stdout)


def main() -> int:
    errors: list[str] = []
    for fixture in FIXTURES_TO_TEST:
        if not fixture.is_file():
            errors.append(f"missing fixture: {fixture.name}")
            continue
        doc = json.loads(fixture.read_text())
        required_spin_count = 0
        try:
            required_spin_count = (load_profile_for_document(doc).get("spins") or {}).get("count") or 0
        except (KeyError, ValueError):
            pass
        py = compute_ice_coverage(
            doc.get("events") or [],
            music_duration_sec=(doc.get("music") or {}).get("durationSec"),
            required_spin_count=required_spin_count,
        )
        if not py:
            errors.append(f"{fixture.name}: Python ice coverage returned null")
            continue

        try:
            ts = typescript_result(fixture)
        except RuntimeError as exc:
            errors.append(f"{fixture.name}: {exc}")
            continue

        for key in ("stretchIndex", "touchFraction", "balanceScore", "coverageCeilingFraction"):
            pv, tv = py[key], ts[key]
            if key == "stretchIndex":
                if pv != tv:
                    errors.append(f"{fixture.name} {key}: python={pv} ts={tv}")
            elif abs(pv - tv) > 0.02:
                errors.append(f"{fixture.name} {key}: python={pv:.4f} ts={tv:.4f}")

    if errors:
        print("[ERROR]: ice coverage parity failed")
        for e in errors:
            print(f"  - {e}")
        return 1

    print(f"[OK]: ice coverage parity on {len(FIXTURES_TO_TEST)} fixtures")
    return 0


if __name__ == "__main__":
    sys.exit(main())
