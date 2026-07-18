#!/usr/bin/env python3
"""CI: governance gate — consent status, feature refusal, import default."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
FIXTURES = ROOT / "data" / "fixtures"

sys.path.insert(0, str(ROOT / "scripts"))

from governance import (  # noqa: E402
    ConsentRequiredError,
    check_feature_gate,
    consent_status,
    has_personalization_consent,
    require_personalization,
    validate_athlete_consent,
)


def main() -> int:
    failed = 0

    athlete = json.loads((FIXTURES / "athlete.example.json").read_text())
    if not has_personalization_consent(athlete):
        print("[FAIL] demo fixture must carry granted consent")
        failed += 1

    athlete_no = {**athlete, "provenance": {"consent": {"status": "none"}}}
    if has_personalization_consent(athlete_no):
        print("[FAIL] status none must not grant personalization")
        failed += 1

    gate = check_feature_gate("OPTIMIZER", athlete_no)
    if gate["allowed"]:
        print("[FAIL] optimizer must refuse without consent")
        failed += 1

    try:
        require_personalization("OPTIMIZER", athlete_no)
        print("[FAIL] require_personalization should raise")
        failed += 1
    except ConsentRequiredError as exc:
        if exc.feature != "OPTIMIZER":
            print(f"[FAIL] wrong feature on error: {exc.feature}")
            failed += 1

    bad = {
        **athlete,
        "provenance": {"consent": {"status": "granted"}},
    }
    if not validate_athlete_consent(bad):
        print("[FAIL] granted without attestation should validate-fail")
        failed += 1

    if consent_status({}) != "none":
        print("[FAIL] absent consent must be none")
        failed += 1

    proc = subprocess.run(
        ["npx", "vite-node", "scripts/governance-gate-test.ts"],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        print(proc.stderr or proc.stdout)
        failed += 1
    else:
        print(proc.stdout.strip())

    # Optimizer CLI must refuse non-consented athlete
    optimizer_script = (ROOT / "scripts" / "optimizer.py").read_text()
    if "require_personalization" not in optimizer_script:
        print("[FAIL] optimizer.py must call require_personalization")
        failed += 1

    try:
        from optimizer import propose_slot_alternatives  # noqa: E402

        doc = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text())
        propose_slot_alternatives(doc, athlete_no, "e5")
        print("[FAIL] propose_slot_alternatives must refuse without consent")
        failed += 1
    except ConsentRequiredError:
        pass

    if failed:
        print(f"[ERROR]: {failed} governance gate check(s) failed")
        return 1
    print("[OK]: governance gate tests passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
