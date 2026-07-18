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
        print(f"[ERROR]: {failed} optimizer parity check(s) failed before deferral check")
    else:
        print(f"[OK]: optimizer parity passed ({len(py_rows)} proposals for {EVENT_ID})")

    # Incomplete placement: spin swaps must not inherit jump-pass failures.
    partial = json.loads(json.dumps(doc))
    for e in partial.get("events", []):
        if e.get("kind") == "element":
            e.pop("entry", None)
            e.pop("exit", None)
    spin_id = next(
        e["id"]
        for e in partial["events"]
        if e.get("kind") == "element" and (e.get("element") or {}).get("type") == "spin"
    )
    partial_rows = propose_slot_alternatives(partial, athlete, spin_id)
    if not partial_rows:
        print("[FAIL] expected proposals for spin slot on partial program")
        failed += 1
    elif any(not r.get("compliant") for r in partial_rows):
        print("[FAIL] partial program must defer compliance (no illegal spin proposals)")
        failed += 1
    elif not all(r.get("complianceDeferred") for r in partial_rows):
        print("[FAIL] partial program proposals must set complianceDeferred")
        failed += 1
    else:
        print("[OK]: optimizer defers compliance until all elements are on ice")

    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
