#!/usr/bin/env python3
"""Verify TypeScript runtime engine matches Python reference on golden fixture."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from compliance import check, is_compliant
from data_loader import load_profile_for_document
from paths import FIXTURES
from scoring import element_value as ev, index_catalogue
from data_loader import load_elements_catalogue_for_document

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
FIXTURE = FIXTURES / "example.junior-ladies-sp.json"
EXPECTED_TES = 30.80


def python_golden() -> dict:
    doc = json.loads(FIXTURE.read_text())
    profile = load_profile_for_document(doc)
    cat = load_elements_catalogue_for_document(doc)
    jump, spin, seq = index_catalogue(cat)

    elements = {}
    for e in doc["events"]:
        if e["kind"] != "element":
            continue
        code = e["element"]["code"]
        elements[code] = ev(code, jump=jump, spin=spin, seq=seq)

    total = round(sum(elements.values()), 2)
    findings = check(doc, profile)
    return {
        "engine": "python",
        "totalTes": total,
        "compliant": is_compliant(findings),
        "failCount": sum(1 for s, _ in findings if s == "FAIL"),
        "rulesetId": doc.get("ruleset", {}).get("id"),
        "elements": elements,
    }


def typescript_golden() -> dict:
    result = subprocess.run(
        ["npx", "vite-node", "scripts/parity.ts"],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"TS parity runner failed:\n{result.stderr or result.stdout}"
        )
    return json.loads(result.stdout)


def main() -> int:
    py = python_golden()
    try:
        ts = typescript_golden()
    except RuntimeError as exc:
        print(f"[ERROR]: {exc}")
        return 1

    errors: list[str] = []

    if py["totalTes"] != EXPECTED_TES:
        errors.append(f"Python TES {py['totalTes']} != expected {EXPECTED_TES}")

    if abs(py["totalTes"] - ts["totalTes"]) > 0.01:
        errors.append(f"TES mismatch: python={py['totalTes']} ts={ts['totalTes']}")

    if py["compliant"] != ts["compliant"]:
        errors.append(
            f"Compliance mismatch: python={py['compliant']} ts={ts['compliant']}"
        )

    if py["failCount"] != ts["failCount"]:
        errors.append(
            f"Fail count mismatch: python={py['failCount']} ts={ts['failCount']}"
        )

    for code, py_val in py["elements"].items():
        ts_val = ts.get("elements", {}).get(code)
        if ts_val is None:
            errors.append(f"TS missing element {code}")
        elif abs((py_val or 0) - (ts_val or 0)) > 0.01:
            errors.append(f"Element {code}: python={py_val} ts={ts_val}")

    if errors:
        for err in errors:
            print(f"[ERROR]: parity: {err}")
        return 1

    print(
        f"[SUCCESS]: Python ↔ TypeScript parity OK "
        f"(TES={py['totalTes']}, compliant={py['compliant']})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
