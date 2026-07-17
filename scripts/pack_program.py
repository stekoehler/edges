#!/usr/bin/env python3
"""Pack a program JSON (+ optional audio) into a .edges package."""

import argparse
import sys
from pathlib import Path

import json

from paths import FIXTURES
from package_lib import pack_program


def main() -> int:
    parser = argparse.ArgumentParser(description="Pack program JSON into .edges zip")
    parser.add_argument(
        "program",
        nargs="?",
        default=str(FIXTURES / "example.junior-ladies-sp.json"),
        help="Path to program JSON",
    )
    parser.add_argument("-o", "--output", help="Output .edges path")
    parser.add_argument("-a", "--audio", help="Audio file to bundle (wav/mp3)")
    args = parser.parse_args()

    program_path = Path(args.program)
    program = json.loads(program_path.read_text())

    audio_bytes = None
    if args.audio:
        audio_bytes = Path(args.audio).read_bytes()

    out_path = Path(args.output) if args.output else program_path.with_suffix(".edges")
    blob = pack_program(program, audio_bytes)
    out_path.write_bytes(blob)
    print(f"[SUCCESS]: Packed {program_path.name} → {out_path} ({len(blob)} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
