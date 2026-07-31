#!/usr/bin/env python3
"""CI: structured jump combination rules."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from compliance import check, is_compliant  # noqa: E402
from data_loader import load_profile  # noqa: E402

PROFILE_ID = "isu.singles.2026-27.advanced-novice.ladies.sp"


def el(eid: str, code: str, etype: str, start: float) -> dict:
    return {
        "id": eid,
        "kind": "element",
        "time": {"startSec": start, "endSec": start + 3},
        "element": {"code": code, "type": etype},
    }


def sp_doc(axel: str, solo: str, combo: str) -> dict:
    return {
        "formatVersion": "0.4",
        "segment": "short",
        "music": {"durationSec": 140},
        "ruleset": {"id": PROFILE_ID, "mode": "manual"},
        "events": [
            el("j1", axel, "jump", 10),
            el("j2", solo, "jump", 20),
            el("j3", combo, "jump_combo", 30),
            el("s1", "LSp3", "spin", 40),
            el("s2", "CCoSp3", "spin", 50),
            el("sq1", "StSq1", "step_sequence", 60),
        ],
    }


def main() -> int:
    profile = load_profile(PROFILE_ID)
    assert profile is not None

    legal = sp_doc("2A", "2Lz", "2Lo+2T")
    assert is_compliant(check(legal, profile)), "legal combo should pass"

    bad_second = sp_doc("2A", "2Lz", "2Lo+2Lo")
    assert any(
        s == "FAIL" and "second leg" in m for s, m in check(bad_second, profile)
    ), "bad second leg should fail"

    repeat = sp_doc("2A", "2Lz", "2Lz+2T")
    assert any(
        s == "FAIL" and "repeats solo" in m for s, m in check(repeat, profile)
    ), "repeat solo should fail"

    print("[OK]: jump combo Python tests passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
