#!/usr/bin/env python3
"""CI: variety jump bonus — Python mirror."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from data_loader import load_profile  # noqa: E402
from variety_bonus import collect_jump_types, variety_bonus_points  # noqa: E402

PROFILE_ID = "isu.singles.2026-27.basic-novice.ladies.fs"


def jump_event(eid: str, code: str, etype: str, start: float) -> dict:
    return {
        "id": eid,
        "kind": "element",
        "time": {"startSec": start, "endSec": start + 3},
        "element": {"code": code, "type": etype},
    }


def main() -> int:
    profile = load_profile(PROFILE_ID)
    assert profile is not None, f"load {PROFILE_ID}"
    assert profile["jumps"]["varietyBonus"]["points"] == 2

    complete = {
        "formatVersion": "0.4",
        "segment": "free",
        "music": {"durationSec": 150},
        "ruleset": {"id": PROFILE_ID, "mode": "manual"},
        "events": [
            jump_event("j1", "2A", "jump", 10),
            jump_event("j2", "2Lz", "jump", 20),
            jump_event("j3", "2S", "jump", 30),
            jump_event("j4", "2F", "jump", 40),
            jump_event("j5", "2Lo+2T", "jump_combo", 50),
        ],
    }
    assert variety_bonus_points(complete, profile) == 2.0
    assert len(collect_jump_types(complete)) == 6

    missing_lo = {
        **complete,
        "events": [
            jump_event("j1", "2A", "jump", 10),
            jump_event("j2", "2Lz", "jump", 20),
            jump_event("j3", "2S", "jump", 30),
            jump_event("j4", "2F", "jump", 40),
            jump_event("j5", "2Lz+2T", "jump_combo", 50),
        ],
    }
    assert variety_bonus_points(missing_lo, profile) == 0.0

    print("[OK]: variety bonus Python tests passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
