"""CI: second-half factor and 80% repeat — same table as app/scripts/jump-credits-test.ts."""

from __future__ import annotations

import json
import sys

from paths import FIXTURES
from program_score import score_program


def main() -> int:
    table = json.loads((FIXTURES / "jump-credits.json").read_text(encoding="utf-8"))
    failed = 0
    for case in table["cases"]:
        events = [
            {
                "id": f"j{i}",
                "kind": "element",
                "time": {"startSec": start, "durationSec": 2},
                "element": {
                    "code": code,
                    "type": "jump_combo" if "+" in code else "jump",
                    "plannedGOE": goe,
                },
            }
            for i, (start, code, goe, _, _) in enumerate(case["jumps"])
        ]
        doc = {
            "discipline": "singles",
            "segment": "short" if case["ruleset"].endswith(".sp") else "free",
            "ruleset": {
                "id": case["ruleset"],
                "sovTableId": case.get("sov", "isu.comm2786.sov.2026-27"),
            },
            "events": events[::-1],
        }
        lines = score_program(doc)["elements"]
        for line, (start, code, _, base, goe) in zip(lines, case["jumps"], strict=True):
            if abs(line["baseValue"] - base) > 0.001 or abs(line["goePoints"] - goe) > 0.001:
                print(
                    f"[FAIL]: {case['name']}: {code} at {start}s gives "
                    f"{line['baseValue']} + {line['goePoints']}, expected {base} + {goe}"
                )
                failed += 1
    if failed:
        print(f"[ERROR]: {failed} credited value(s) wrong")
        return 1
    print(f"[OK]: jump credits passed ({len(table['cases'])} programs)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
