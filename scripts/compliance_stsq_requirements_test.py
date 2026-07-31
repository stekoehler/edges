#!/usr/bin/env python3
"""CI: StSq turn preset requirements."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from compliance import check  # noqa: E402
from data_loader import load_profile  # noqa: E402

PROFILE_ID = "isu.singles.2026-27.advanced-novice.ladies.sp"


def turn(eid: str, code: str, ref: str, start: float) -> dict:
    return {
        "id": eid,
        "kind": "step",
        "label": code,
        "time": {"startSec": start, "durationSec": 2},
        "element": {"code": code, "type": "step_turn"},
        "stepSequenceRef": ref,
    }


def doc_with_turns(turns: list[dict]) -> dict:
    return {
        "formatVersion": "0.4",
        "segment": "short",
        "music": {"durationSec": 140},
        "ruleset": {"id": PROFILE_ID, "mode": "manual"},
        "events": [
            {
                "id": "sq1",
                "kind": "element",
                "time": {"startSec": 60, "endSec": 70},
                "element": {"code": "StSq2", "type": "step_sequence"},
            },
            *turns,
        ],
    }


def main() -> int:
    profile = load_profile(PROFILE_ID)
    assert profile is not None

    compiled = doc_with_turns([turn("t1", "Co", "sq1", 60), turn("t2", "Lo", "sq1", 62)])
    assert any(s == "PASS" and "Forward outside counter" in m for s, m in check(compiled, profile))

    missing = doc_with_turns([turn("t1", "Co", "sq1", 60)])
    assert any(s == "FAIL" and "Backward outside loop" in m for s, m in check(missing, profile))

    shell = doc_with_turns([])
    assert any(s == "WARN" and "not compiled" in m for s, m in check(shell, profile))

    print("[OK]: StSq requirements Python tests passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
