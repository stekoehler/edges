"""Achievement bonus tests."""

from __future__ import annotations

import json

from achievement_bonus import achievement_bonus_points
from paths import PROFILES

SP_ID = "isu.singles.2026-27.advanced-novice.ladies.sp"
FS_ID = "isu.singles.2026-27.advanced-novice.ladies.fs"
sp_profile = json.loads((PROFILES / "profile.2026-27.advanced-novice-ladies-sp.json").read_text())
fs_profile = json.loads((PROFILES / "profile.2026-27.advanced-novice-ladies-fs.json").read_text())


def sp_doc(axel: str, solo: str, combo: str) -> dict:
    return {
        "events": [
            {"kind": "element", "element": {"type": "jump", "code": axel}},
            {"kind": "element", "element": {"type": "jump", "code": solo}},
            {"kind": "element", "element": {"type": "jump_combo", "code": combo}},
        ]
    }


def test_sp_full() -> None:
    assert achievement_bonus_points(sp_doc("2A", "3Lz", "2Lo+2T"), sp_profile) == 2


def test_fs_full() -> None:
    doc = {
        "events": [
            {"kind": "element", "element": {"type": "jump", "code": "2A"}},
            {"kind": "element", "element": {"type": "jump", "code": "3Lz"}},
            {"kind": "element", "element": {"type": "jump", "code": "3F"}},
        ]
    }
    assert achievement_bonus_points(doc, fs_profile) == 3


if __name__ == "__main__":
    test_sp_full()
    test_fs_full()
    print("[OK]: achievement bonus tests passed")
