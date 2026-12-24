#!/usr/bin/env python3
"""CI: program score forecast — Python ↔ TypeScript parity."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
FIXTURES = ROOT / "data" / "fixtures"

sys.path.insert(0, str(ROOT / "scripts"))

from age_groups import segment_factor_for_program  # noqa: E402
from program_score import score_program  # noqa: E402

TOLERANCE = 0.02


def main() -> int:
    doc = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text())
    athlete = json.loads((FIXTURES / "athlete.example.json").read_text())
    py = score_program(doc, athlete)

    proc = subprocess.run(
        ["npx", "vite-node", "scripts/program-score-parity.ts"],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        print(proc.stderr or proc.stdout)
        return 1
    ts = json.loads(proc.stdout)

    failed = 0
    for key in ("tes", "pcs", "tss"):
        if abs(py[key] - ts[key]) > TOLERANCE:
            print(f"[FAIL] {key}: py={py[key]} ts={ts[key]}")
            failed += 1
    if py["pcsSource"] != ts["pcsSource"]:
        print(f"[FAIL] pcsSource: py={py['pcsSource']!r} ts={ts['pcsSource']!r}")
        failed += 1
    if len(py["elements"]) != ts["elementCount"]:
        print(f"[FAIL] element count py={len(py['elements'])} ts={ts['elementCount']}")
        failed += 1

    if py["tes"] != 31.29:
        print(f"[FAIL] expected TES 31.29 with neutral GOE, got {py['tes']}")
        failed += 1
    if py["pcs"] != 26.61:
        print(f"[FAIL] expected PCS 26.61 for junior women short, got {py['pcs']}")
        failed += 1

    # The app stores female/male, older files ladies/men; both must find the published factor.
    for gender, factor in (("female", 2.67), ("ladies", 2.67), ("male", 3.33), ("men", 3.33)):
        free = {**doc, "segment": "free", "competition": {"category": "junior", "gender": gender}}
        got = segment_factor_for_program(free)
        if got != factor:
            print(f"[FAIL] junior {gender} free factor: {got}, expected {factor}")
            failed += 1

    if failed:
        print(f"[ERROR]: {failed} program score parity check(s) failed")
        return 1
    print(f"[OK]: program score parity passed (TSS={py['tss']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
