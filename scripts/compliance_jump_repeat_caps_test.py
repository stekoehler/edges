"""Jump repeat caps tests."""

from __future__ import annotations

import json

from compliance import check
from paths import PROFILES

adv_profile = json.loads(
    (PROFILES / "profile.2026-27.advanced-novice-ladies-fs.json").read_text()
)


def adv_doc(codes: list[tuple[str, str]]) -> dict:
    events = [
        {
            "kind": "element",
            "element": {"type": etype, "code": code},
        }
        for code, etype in codes
    ]
    return {
        "formatVersion": "0.4",
        "segment": "free",
        "music": {"durationSec": 180},
        "ruleset": {"id": adv_profile["profileId"], "mode": "manual"},
        "events": events,
    }


def test_lz_type_cap() -> None:
    doc = adv_doc(
        [
            ("2A", "jump"),
            ("3Lz", "jump"),
            ("3Lz", "jump"),
            ("3Lz+2T", "jump_combo"),
            ("2Lo+2T", "jump_combo"),
        ]
    )
    assert any(
        s == "FAIL" and "Jump type Lz" in m for s, m in check(doc, adv_profile)
    ), "3x Lz type should fail"


if __name__ == "__main__":
    test_lz_type_cap()
    print("[OK]: compliance jump repeat caps tests passed")
