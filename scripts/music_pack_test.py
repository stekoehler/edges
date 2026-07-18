#!/usr/bin/env python3
"""Music pack invariants — reference vs embedded export parity."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from music_beat_map import beat_at_sec, sec_at_beat
from package_lib import pack_program, unpack_package
from paths import FIXTURES, ROOT

SAMPLES = ROOT / "data" / "samples"


def fail(msg: str) -> int:
    print(f"[ERROR]: {msg}")
    return 1


def main() -> int:
    fixture = FIXTURES / "scratch.coach-built.json"
    program = json.loads(fixture.read_text())
    audio_path = SAMPLES / "tiny-music.wav"
    if not audio_path.is_file():
        return fail(f"missing fixture {audio_path}")
    audio_bytes = audio_path.read_bytes()

    beat_map = [{"atSec": 0, "bpm": 120, "beatsPerBar": 4}]
    program["music"] = {
        **program.get("music", {}),
        "durationSec": 10.0,
        "beatMap": beat_map,
    }

    embedded = pack_program(program, audio_bytes, audio_mime="audio/wav", embed_audio=True)
    reference = pack_program(program, audio_bytes, audio_mime="audio/wav", embed_audio=False)

    if len(reference) >= 50_000:
        return fail(f"reference package too large: {len(reference)} bytes")
    if len(embedded) <= len(reference):
        return fail("embedded package should be larger than reference")

    emb = unpack_package(embedded)
    ref = unpack_package(reference)

    for key in ("durationSec", "beatMap"):
        if emb["program"]["music"].get(key) != ref["program"]["music"].get(key):
            return fail(f"music.{key} differs between embedded and reference")

    if emb["program"]["music"]["audioRef"] != ref["program"]["music"]["audioRef"]:
        return fail("audioRef should match when hashed from same bytes")

    if not emb["assets"]:
        return fail("embedded package missing audio asset")
    if ref["assets"]:
        return fail("reference package should not bundle audio")

    b = beat_at_sec(2.5, beat_map)
    s = sec_at_beat(b, beat_map)
    if abs(s - 2.5) > 0.02:
        return fail(f"beat round-trip drift: {s}")

    print("[SUCCESS]: music pack reference/embedded invariants OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
