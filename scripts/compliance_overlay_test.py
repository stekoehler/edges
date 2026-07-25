#!/usr/bin/env python3
"""WP-G — compliance overlay checker (Python)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from compliance import check, check_overlay, spin_code_has_features
from data_loader import load_profile_for_document
from paths import FIXTURES

ROOT = Path(__file__).resolve().parent.parent
COMPLIANCE_FIXTURES = ROOT / "data" / "fixtures" / "compliance"


def main() -> int:
    assert spin_code_has_features("FSSp4"), "FSSp4 has features"
    assert spin_code_has_features("CCoSp4"), "CCoSp4 has features"
    assert not spin_code_has_features("LSp4"), "LSp4 has no overlay features"

    doc = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text())
    overlay = json.loads((COMPLIANCE_FIXTURES / "overlay.no-spin-features.json").read_text())
    doc["ruleset"] = {**(doc.get("ruleset") or {}), "overlay": overlay}
    profile = load_profile_for_document(doc)
    findings = check(doc, profile)
    overlay_fail = sum(1 for status, msg in findings if status == "FAIL" and "spin features" in msg)
    if overlay_fail < 2:
        print(f"[FAIL]: expected >=2 spin feature overlay failures, got {overlay_fail}")
        return 1

    mini = {
        **doc,
        "events": [
            {
                "id": "cq",
                "kind": "element",
                "time": {"startSec": 0},
                "element": {"code": "ChSq1", "type": "choreo_sequence"},
            }
        ],
    }
    forbidden = json.loads((COMPLIANCE_FIXTURES / "overlay.forbidden-choreo.json").read_text())
    forbidden_findings = check_overlay(mini, forbidden)
    if not any(status == "FAIL" for status, _ in forbidden_findings):
        print("[FAIL]: forbiddenTypes overlay should fail on ChSq1")
        return 1

    max_triple = json.loads((COMPLIANCE_FIXTURES / "overlay.max-triple.json").read_text())
    quad = {
        **doc,
        "events": [
            {
                "id": "q",
                "kind": "element",
                "time": {"startSec": 0},
                "element": {"code": "4Lz", "type": "jump"},
            }
        ],
    }
    max_findings = check_overlay(quad, max_triple)
    if not any(status == "FAIL" and "4Lz" in msg for status, msg in max_findings):
        print("[FAIL]: jump.maxRevolution overlay should fail on 4Lz")
        return 1

    print(json.dumps({"ok": True, "overlayFailCount": overlay_fail}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
