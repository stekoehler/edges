#!/usr/bin/env python3
"""CI: optimizer proposal parity — Python ↔ TypeScript."""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
FIXTURES = ROOT / "data" / "fixtures"

sys.path.insert(0, str(ROOT / "scripts"))

from governance import ConsentRequiredError  # noqa: E402
from optimizer import propose_slot_alternatives  # noqa: E402

EVENT_ID = os.environ.get("OPTIMIZER_PARITY_EVENT", "e5")
TOLERANCE = 0.02


def python_proposals() -> list[dict]:
    doc = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text())
    athlete = json.loads((FIXTURES / "athlete.example.json").read_text())
    rows = propose_slot_alternatives(doc, athlete, EVENT_ID)
    return [
        {
            "code": r["code"],
            "absoluteEv": r["absoluteEv"],
            "deltaEv": r["deltaEv"],
            "confidence": r["confidence"],
            "evTier": r["evTier"],
            "compliant": r["compliant"],
        }
        for r in rows
    ]


def typescript_proposals() -> list[dict]:
    env = {**os.environ, "OPTIMIZER_PARITY_EVENT": EVENT_ID}
    proc = subprocess.run(
        ["npx", "vite-node", "scripts/optimizer-parity.ts"],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
        env=env,
    )
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr or proc.stdout)
    data = json.loads(proc.stdout)
    return data["proposals"]


def main() -> int:
    failed = 0

    athlete = json.loads((FIXTURES / "athlete.example.json").read_text())
    athlete_no = {**athlete, "provenance": {"consent": {"status": "none"}}}
    doc = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text())

    try:
        propose_slot_alternatives(doc, athlete_no, EVENT_ID)
        print("[FAIL] optimizer must refuse non-consented athlete")
        failed += 1
    except ConsentRequiredError:
        pass

    py_rows = python_proposals()
    ts_rows = typescript_proposals()

    if len(py_rows) != len(ts_rows):
        print(f"[FAIL] proposal count py={len(py_rows)} ts={len(ts_rows)}")
        failed += 1
    else:
        ts_by_code = {r["code"]: r for r in ts_rows}
        for pr in py_rows:
            tr = ts_by_code.get(pr["code"])
            if not tr:
                print(f"[FAIL] missing TS proposal for {pr['code']}")
                failed += 1
                continue
            for key in ("absoluteEv", "deltaEv"):
                if abs(pr[key] - tr[key]) > TOLERANCE:
                    print(f"[FAIL] {pr['code']} {key}: py={pr[key]} ts={tr[key]}")
                    failed += 1
            for key in ("confidence", "evTier", "compliant"):
                if pr[key] != tr[key]:
                    print(f"[FAIL] {pr['code']} {key}: py={pr[key]!r} ts={tr[key]!r}")
                    failed += 1

    if failed:
        print(f"[ERROR]: {failed} optimizer parity check(s) failed")
        return 1
    print(f"[OK]: optimizer parity passed ({len(py_rows)} proposals for {EVENT_ID})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
