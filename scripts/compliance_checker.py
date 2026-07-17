#!/usr/bin/env python3
"""Run compliance checks — profile resolved from program ruleset.id via manifest."""

import argparse
import copy
import json
import sys
from pathlib import Path

from compliance import check, is_compliant
from data_loader import load_profile_for_document, validate_manifest
from paths import BROKEN_FIXTURES, FIXTURES


def run(path: Path, label: str | None = None, *, quiet_summary: bool = False) -> int:
    doc = json.loads(path.read_text())
    profile = load_profile_for_document(doc)
    title = label or path.name
    print(f"\n=== COMPLIANCE: {title} vs {profile['profileId']} ===")
    findings = check(doc, profile)
    for status, msg in findings:
        mark = {"PASS": " ok ", "FAIL": "FAIL", "WARN": "warn"}[status]
        print(f"  [{mark}] {msg}")
    ok = is_compliant(findings)
    n_fail = sum(1 for s, _ in findings if s == "FAIL")
    print(f"  ---- {'COMPLIANT' if ok else f'NON-COMPLIANT ({n_fail} violation(s))'} ----")
    return 0 if ok else 1


def write_adversarial_fixtures() -> list[tuple[Path, str]]:
    base = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text())

    b1 = copy.deepcopy(base)
    for e in b1["events"]:
        if e.get("element", {}).get("code") == "2A":
            e["element"]["code"] = "1A"
    broken1 = BROKEN_FIXTURES / "broken-single-axel.json"
    broken1.write_text(json.dumps(b1, indent=2))

    b2 = copy.deepcopy(base)
    b2["events"].append(
        {
            "id": "cq",
            "kind": "element",
            "time": {"startSec": 140},
            "element": {"code": "ChSq1", "type": "choreo_sequence"},
        }
    )
    b2["events"] = [e for e in b2["events"] if e.get("element", {}).get("code") != "LSp4"]
    broken2 = BROKEN_FIXTURES / "broken-choreo-seq-missing-spin.json"
    broken2.write_text(json.dumps(b2, indent=2))

    b3 = copy.deepcopy(base)
    for e in b3["events"]:
        if e.get("element", {}).get("code") == "LSp4":
            e["element"]["code"] = "FSSp4"
    b3["music"]["durationSec"] = 205
    broken3 = BROKEN_FIXTURES / "broken-duplicate-spin-overlong.json"
    broken3.write_text(json.dumps(b3, indent=2))

    return [
        (broken1, "BROKEN: single axel"),
        (broken2, "BROKEN: illegal choreo seq + missing spin"),
        (broken3, "BROKEN: duplicate spin + overlong"),
    ]


def run_adversarial_suite() -> int:
    """Pass when each adversarial fixture is correctly rejected."""
    code = 0
    for path, label in write_adversarial_fixtures():
        if run(path, label) == 0:
            print(f"[ERROR]: {label} should be NON-COMPLIANT but passed")
            code = 1
    return code


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Compliance checker (profile from ruleset.id)")
    parser.add_argument("program", nargs="?", help="Program JSON path")
    parser.add_argument(
        "--adversarial",
        action="store_true",
        help="Verify adversarial fixtures are rejected (for CI/dev)",
    )
    args = parser.parse_args()

    manifest_errors = validate_manifest()
    if manifest_errors:
        for err in manifest_errors:
            print(f"[ERROR]: manifest: {err}")
        sys.exit(1)

    if args.program:
        sys.exit(run(Path(args.program), Path(args.program).name))

    if args.adversarial:
        sys.exit(run_adversarial_suite())

    # Default: reference program only (exit 0 when compliant)
    sys.exit(run(FIXTURES / "example.junior-ladies-sp.json", "reference program"))
