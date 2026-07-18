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

    if py["tes"] != 30.8:
        print(f"[FAIL] expected TES 30.8 with neutral GOE, got {py['tes']}")
        failed += 1
    if py["pcs"] != 20.0:
        print(f"[FAIL] expected PCS 20.0 for junior short, got {py['pcs']}")
        failed += 1

    if failed:
        print(f"[ERROR]: {failed} program score parity check(s) failed")
        return 1
    print(f"[OK]: program score parity passed (TSS={py['tss']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
