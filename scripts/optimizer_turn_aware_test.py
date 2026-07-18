#!/usr/bin/env python3
"""CI: turn-aware optimizer proposals — Python ↔ TypeScript."""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"

sys.path.insert(0, str(ROOT / "scripts"))

from optimizer import propose_slot_alternatives  # noqa: E402

TOLERANCE = 0.02


def _sample_doc() -> dict:
    return {
        "formatVersion": "0.4",
        "discipline": "W",
        "rink": {"standard": "olympic", "units": "m", "origin": "center"},
        "music": {"durationSec": 120},
        "events": [
            {
                "id": "sq1",
                "kind": "element",
                "label": "StSq2",
                "time": {"startSec": 10, "durationSec": 4},
                "element": {"code": "StSq2", "type": "step_sequence", "plannedBaseValue": 2.6},
            },
            {
                "id": "t1",
                "kind": "step",
                "label": "Br",
                "time": {"startSec": 10, "durationSec": 2},
                "element": {"code": "Br", "type": "step_turn"},
                "stepSequenceRef": "sq1",
            },
            {
                "id": "t2",
                "kind": "step",
                "label": "Ro",
                "time": {"startSec": 12, "durationSec": 2},
                "element": {"code": "Ro", "type": "step_turn"},
                "stepSequenceRef": "sq1",
            },
            {
                "id": "t3",
                "kind": "step",
                "label": "Co",
                "time": {"startSec": 14, "durationSec": 2},
                "element": {"code": "Co", "type": "step_turn"},
                "stepSequenceRef": "sq1",
            },
            {
                "id": "t4",
                "kind": "step",
                "label": "Tw",
                "time": {"startSec": 16, "durationSec": 2},
                "element": {"code": "Tw", "type": "step_turn"},
                "stepSequenceRef": "sq1",
            },
            {
                "id": "t5",
                "kind": "step",
                "label": "Lo",
                "time": {"startSec": 18, "durationSec": 2},
                "element": {"code": "Lo", "type": "step_turn"},
                "stepSequenceRef": "sq1",
            },
        ],
        "ruleset": {
            "id": "isu.singles.2025-26.junior.ladies.sp",
            "sovTableId": "isu.comm2701.sov.2025-26",
        },
    }


def _athlete() -> dict:
    return {
        "athleteId": "test",
        "label": "Test",
        "discipline": "singles",
        "ageGroup": "junior",
        "roster": {
            "jumps": [],
            "spins": [],
            "steps": [
                {"code": "StSq2", "successRate": 0.95},
                {"code": "StSq3", "successRate": 0.9},
            ],
        },
        "provenance": {
            "consent": {
                "status": "granted",
                "attestation": {
                    "attestedBy": "test",
                    "statement": "test",
                    "timestampUtc": "2026-07-18T00:00:00.000Z",
                    "append_only": True,
                },
            }
        },
    }


def python_rows(event_id: str) -> list[dict]:
    rows = propose_slot_alternatives(_sample_doc(), _athlete(), event_id)
    return [
        {
            "code": r["code"],
            "absoluteEv": r["absoluteEv"],
            "deltaEv": r["deltaEv"],
            "turnEventId": r.get("turnSwap", {}).get("turnEventId"),
            "toCode": r.get("turnSwap", {}).get("toCode"),
        }
        for r in rows
    ]


def typescript_rows(event_id: str) -> list[dict]:
    env = {**os.environ, "OPTIMIZER_TURN_EVENT": event_id}
    proc = subprocess.run(
        ["npx", "vite-node", "scripts/optimizer-turn-aware-parity.ts"],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
        env=env,
    )
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr or proc.stdout)
    return json.loads(proc.stdout)["proposals"]


def main() -> int:
    failed = 0
    event_id = os.environ.get("OPTIMIZER_TURN_EVENT", "t1")

    py_rows = python_rows(event_id)
    if not py_rows:
        print("[FAIL] expected turn-aware proposals")
        return 1
    if any(r.get("turnEventId") is None for r in py_rows):
        print("[FAIL] proposals must include turnSwap metadata")
        failed += 1

    ts_rows = typescript_rows(event_id)
    if len(py_rows) != len(ts_rows):
        print(f"[FAIL] proposal count py={len(py_rows)} ts={len(ts_rows)}")
        failed += 1
    else:
        ts_by_key = {(r["turnEventId"], r["toCode"]): r for r in ts_rows}
        for pr in py_rows:
            key = (pr["turnEventId"], pr["toCode"])
            tr = ts_by_key.get(key)
            if not tr:
                print(f"[FAIL] missing TS proposal for {key}")
                failed += 1
                continue
            for field in ("absoluteEv", "deltaEv"):
                if abs(pr[field] - tr[field]) > TOLERANCE:
                    print(f"[FAIL] {key} {field}: py={pr[field]} ts={tr[field]}")
                    failed += 1

    if failed:
        print(f"[ERROR]: {failed} turn-aware optimizer parity check(s) failed")
        return 1
    print(f"[OK]: turn-aware optimizer parity passed ({len(py_rows)} proposals for {event_id})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
