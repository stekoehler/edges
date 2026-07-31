"""
Jump layout compliance tests.
Run: uv run python scripts/compliance_jump_layout_test.py
"""

from __future__ import annotations

from compliance import check
from paths import PROFILES
import json

PROFILE_ID = "isu.singles.2026-27.basic-novice.ladies.fs"
profile = json.loads((PROFILES / "profile.2026-27.basic-novice-ladies-fs.json").read_text())


def fs_doc(solos: list[str], combos: list[tuple[str, str]]) -> dict:
    events = []
    t = 10
    for s in solos:
        events.append(
            {"id": f"j{t}", "kind": "element", "time": {"startSec": t}, "element": {"code": s, "type": "jump"}}
        )
        t += 10
    for code, etype in combos:
        events.append(
            {
                "id": f"c{t}",
                "kind": "element",
                "time": {"startSec": t},
                "element": {"code": code, "type": etype},
            }
        )
        t += 10
    events.extend(
        [
            {"id": "s1", "kind": "element", "time": {"startSec": t}, "element": {"code": "CCoSp2", "type": "spin"}},
            {"id": "s2", "kind": "element", "time": {"startSec": t + 10}, "element": {"code": "SSp2", "type": "spin"}},
            {
                "id": "sq",
                "kind": "element",
                "time": {"startSec": t + 20},
                "element": {"code": "StSq1", "type": "step_sequence"},
            },
        ]
    )
    return {
        "formatVersion": "0.4",
        "segment": "free",
        "music": {"durationSec": 150},
        "ruleset": {"id": PROFILE_ID, "mode": "manual"},
        "events": events,
    }


def test_two_combos() -> None:
    doc = fs_doc(["2A", "2Lz", "2F"], [("2Lo+2T", "jump_combo"), ("2S+2T", "jump_combo")])
    assert not any(s == "FAIL" for s, _ in check(doc, profile)), "two combos should pass"


def test_combo_seq() -> None:
    doc = fs_doc(
        ["2A", "2Lz", "2F"],
        [("2Lo+2T", "jump_combo"), ("2S+2A+SEQ", "jump_sequence")],
    )
    assert not any(s == "FAIL" for s, _ in check(doc, profile)), "combo+sequence should pass"


if __name__ == "__main__":
    test_two_combos()
    test_combo_seq()
    print("[OK]: compliance jump layout tests passed")
