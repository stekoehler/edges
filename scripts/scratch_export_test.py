#!/usr/bin/env python3
"""Scratch coach-built program → .edges → unpack → validate (export path)."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from paths import FIXTURES
from package_lib import pack_program, unpack_package, validate_package

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
FIXTURE = FIXTURES / "scratch.coach-built.json"


def assert_event_geometry(before: dict, after: dict, event_id: str) -> list[str]:
    errors: list[str] = []
    b = next((e for e in before["events"] if e["id"] == event_id), None)
    a = next((e for e in after["events"] if e["id"] == event_id), None)
    if not b or not a:
        errors.append(f"missing event {event_id} after round-trip")
        return errors
    if b.get("pathCurve") != a.get("pathCurve"):
        errors.append(f"{event_id}: pathCurve changed")
    if b.get("entry") != a.get("entry"):
        errors.append(f"{event_id}: entry changed")
    if b.get("beat") != a.get("beat"):
        errors.append(f"{event_id}: beat changed")
    return errors


def python_roundtrip(program: dict) -> tuple[dict, list[str]]:
    errors: list[str] = []
    blob = pack_program(program)
    errors.extend(validate_package(blob))
    if errors:
        return program, errors

    out = unpack_package(blob)["program"]
    if not out["music"]["audioRef"].startswith("sha256:"):
        errors.append("audioRef not content hash")

    if len(out.get("events", [])) != len(program["events"]):
        errors.append("event count changed")

    if out.get("chapters") != program.get("chapters"):
        errors.append("chapters changed")

    errors.extend(assert_event_geometry(program, out, "e2"))
    errors.extend(assert_event_geometry(program, out, "t1"))

    return out, errors


def typescript_roundtrip(program: dict) -> list[str]:
    result = subprocess.run(
        ["npx", "vite-node", "scripts/scratch-export.ts"],
        cwd=APP,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0:
        return [f"TS scratch export failed:\n{result.stderr or result.stdout}"]
    payload = json.loads(result.stdout)
    if not payload.get("ok"):
        return [f"TS scratch export: {payload.get('error', 'unknown error')}"]
    return []


def main() -> int:
    program = json.loads(FIXTURE.read_text())
    print(f"[START]: scratch export test ({FIXTURE.name})")

    _, py_errors = python_roundtrip(program)
    if py_errors:
        for err in py_errors:
            print(f"[ERROR]: python: {err}")
        return 1
    print("[OK]: Python pack/unpack/validate")

    ts_errors = typescript_roundtrip(program)
    if ts_errors:
        for err in ts_errors:
            print(f"[ERROR]: typescript: {err}")
        return 1
    print("[OK]: TypeScript pack/unpack")

    print("[SUCCESS]: Scratch coach-built export round-trip OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
