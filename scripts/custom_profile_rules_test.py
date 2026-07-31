#!/usr/bin/env python3
"""WP-G7 R0 — custom profile v2 rules (Python)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from custom_profile import evaluate_custom_profile, migrate_v1_constraints

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = ROOT / "data" / "fixtures" / "example.junior-ladies-sp.json"
COMPLIANCE = ROOT / "data" / "fixtures" / "compliance"


def main() -> int:
    base = json.loads(FIXTURE.read_text())
    must2a = json.loads((COMPLIANCE / "overlay.v2.must-have-2a.json").read_text())
    no2a = {
        **base,
        "events": [e for e in base["events"] if e.get("element", {}).get("code") != "2A"],
    }
    findings = evaluate_custom_profile(no2a, must2a)
    if not any(s == "FAIL" and "2A" in m for s, m in findings):
        print("[FAIL]: must-have-2a should fail without 2A")
        return 1

    block3lz = json.loads((COMPLIANCE / "overlay.v2.block-3lz.json").read_text())
    with_3lz = {
        **base,
        "events": [
            *base["events"],
            {
                "id": "jz",
                "kind": "element",
                "time": {"startSec": 99},
                "element": {"code": "3Lz", "type": "jump"},
            },
        ],
    }
    if not any(s == "FAIL" for s, _ in evaluate_custom_profile(with_3lz, block3lz)):
        print("[FAIL]: block-3lz should fail on 3Lz")
        return 1

    v1 = json.loads((COMPLIANCE / "overlay.no-spin-features.json").read_text())
    migrated = migrate_v1_constraints(v1["constraints"])
    if len(migrated) != 1 or migrated[0]["scope"] != "spin.features":
        print("[FAIL]: v1 migration shape")
        return 1

    duration150 = json.loads((COMPLIANCE / "overlay.v2.duration-150.json").read_text())
    ok_findings = evaluate_custom_profile({**base, "music": {**base["music"], "durationSec": 152}}, duration150)
    if not any(s == "PASS" for s, _ in ok_findings):
        print("[FAIL]: duration 150±5 should pass at 152s")
        return 1
    fail_findings = evaluate_custom_profile(base, duration150)
    if not any(s == "FAIL" for s, _ in fail_findings):
        print("[FAIL]: duration 150±5 should fail at 160s")
        return 1

    spin_fc = json.loads((COMPLIANCE / "overlay.v2.spin-fc-combo.json").read_text())
    fly_on_combo = {
        **base,
        "events": [
            *[e for e in base["events"] if e.get("element", {}).get("type") != "spin"],
            {
                "id": "bad",
                "kind": "element",
                "time": {"startSec": 50},
                "element": {"code": "FCCoSp3", "type": "spin"},
            },
            {
                "id": "bad2",
                "kind": "element",
                "time": {"startSec": 80},
                "element": {"code": "FCCSp4", "type": "spin"},
            },
        ],
    }
    fc_findings = evaluate_custom_profile(fly_on_combo, spin_fc)
    if not any(s == "FAIL" and "FCCoSp3" in m for s, m in fc_findings):
        print("[FAIL]: FCCoSp3 should fail no-f-on-c rule")
        return 1
    if not any(s == "FAIL" and "FCCSp4" in m for s, m in fc_findings):
        print("[FAIL]: FCCSp4 should fail no-c-on-f rule")
        return 1

    print(json.dumps({"ok": True}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
