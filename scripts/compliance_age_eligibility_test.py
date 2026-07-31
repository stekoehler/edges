#!/usr/bin/env python3
"""CI: age eligibility."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from age_eligibility import evaluate_age_eligibility  # noqa: E402
from data_loader import load_profile  # noqa: E402

PROFILE_ID = "isu.singles.2026-27.advanced-novice.ladies.sp"


def main() -> int:
    profile = load_profile(PROFILE_ID)
    assert profile is not None

    doc = {
        "formatVersion": "0.4",
        "segment": "short",
        "music": {"durationSec": 140},
        "competition": {"gender": "ladies", "season": "2026-27"},
        "ruleset": {"id": PROFILE_ID, "mode": "manual"},
        "events": [],
    }

    assert any(s == "PASS" for s, _ in evaluate_age_eligibility(doc, profile, {"age": 14}))
    assert any(s == "FAIL" for s, _ in evaluate_age_eligibility(doc, profile, {"age": 17}))
    assert any(s == "WARN" for s, _ in evaluate_age_eligibility(doc, profile, {"age": 16}))

    print("[OK]: age eligibility Python tests passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
