#!/usr/bin/env python3
"""Library manifest stamp — friendly ruleset labels (Python parity)."""

from __future__ import annotations

import sys

from package_lib import build_library_stamp, friendly_requirements_profile_label


def main() -> int:
    program = {
        "documentId": "11111111-1111-4111-8111-111111111111",
        "formatVersion": "0.4",
        "discipline": "singles",
        "segment": "short",
        "ruleset": {"id": "isu.singles.2026-27.junior.ladies.sp", "mode": "auto"},
        "events": [
            {
                "id": "e1",
                "kind": "element",
                "time": {"startSec": 0, "durationSec": 2},
                "element": {"code": "3Lz", "type": "jump"},
            }
        ],
    }

    profile_id = program["ruleset"]["id"]
    friendly = friendly_requirements_profile_label(profile_id)
    errors: list[str] = []
    if not friendly or "isu.singles" in friendly:
        errors.append("friendly label should be coach-facing")
    stamp = build_library_stamp(program)
    if stamp.get("complianceStatus") != "deferred":
        errors.append("unplaced elements should defer compliance")
    if stamp.get("rulesetLabel") != friendly:
        errors.append("rulesetLabel should match friendly label")

    if errors:
        for e in errors:
            print(f"[ERROR]: {e}")
        return 1
    print("[SUCCESS]: library_manifest_stamp_test passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
