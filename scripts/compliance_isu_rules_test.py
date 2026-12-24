"""The bundled singles profiles against the ISU rule text, program by program.

Same table as app/scripts/compliance-isu-rules-test.ts, so the two engines cannot drift apart on it.
Run: uv run python scripts/compliance_isu_rules_test.py
"""

from __future__ import annotations

import json
import sys

from compliance import check
from data_loader import load_profile
from paths import FIXTURES

TABLE = FIXTURES / "compliance-rules.singles.2026-27.json"


def element_type(code: str) -> str:
    if code.endswith("+SEQ"):
        return "jump_sequence"
    if "+" in code:
        return "jump_combo"
    if code.startswith("StSq"):
        return "step_sequence"
    if code.startswith("ChSq"):
        return "choreo_sequence"
    return "spin" if "Sp" in code else "jump"


def judge(case: dict) -> list[str]:
    profile_id = f"isu.singles.2026-27.{case['profile']}"
    doc = {
        "formatVersion": "0.4",
        "segment": "short" if case["profile"].endswith(".sp") else "free",
        "music": {"durationSec": case["durationSec"]},
        "ruleset": {"id": profile_id, "mode": "manual"},
        "events": [
            {
                "id": f"e{i}",
                "kind": "element",
                "time": {"startSec": 5 + i * 12, "durationSec": 3},
                "element": {"code": code, "type": element_type(code)},
            }
            for i, code in enumerate(case["elements"])
        ],
    }
    by_status: dict[str, list[str]] = {"PASS": [], "WARN": [], "FAIL": []}
    for status, message in check(doc, load_profile(profile_id)):
        by_status[status].append(message)

    name, fails, want = case["name"], by_status["FAIL"], case["fail"]
    problems = [f"{name}: expected FAIL {w!r}, got {fails}" for w in want if not any(w in m for m in fails)]
    surprise = [m for m in fails if not any(w in m for w in want)]
    if surprise:
        problems.append(f"{name}: unexpected FAIL {surprise}")
    problems += [
        f"{name}: expected WARN {w!r}"
        for w in case.get("warn", [])
        if not any(w in m for m in by_status["WARN"])
    ]
    problems += [
        f"{name}: contradictory PASS {m!r}"
        for never in case.get("neverPass", [])
        for m in by_status["PASS"]
        if never in m
    ]
    return problems


def main() -> int:
    cases = json.loads(TABLE.read_text(encoding="utf-8"))["cases"]
    problems = [p for case in cases for p in judge(case)]
    for problem in problems:
        print(f"[FAIL] {problem}")
    if problems:
        print(f"[ERROR]: {len(problems)} ISU rule check(s) failed")
        return 1
    print(f"[OK]: {len(cases)} programs judged as the ISU rules judge them")
    return 0


if __name__ == "__main__":
    sys.exit(main())
