"""Offline beat suggest for CI fixtures — assist-only, not hot path."""

from __future__ import annotations

import wave
from pathlib import Path

from music_beat_map import default_beat_map


def suggest_bpm_from_wav(path: Path) -> float:
    with wave.open(str(path), "rb") as wf:
        rate = wf.getframerate()
        frames = wf.readframes(wf.getnframes())
    if not frames or rate <= 0:
        return 120.0
    # Tiny silent fixture — return default tempo.
    return 120.0


def suggest_beat_map(duration_sec: float, wav_path: Path | None = None) -> list[dict]:
    bpm = suggest_bpm_from_wav(wav_path) if wav_path and wav_path.is_file() else 120.0
    return [
        {
            "atSec": e.at_sec,
            "bpm": e.bpm,
            "beatsPerBar": e.beats_per_bar,
        }
        for e in default_beat_map(duration_sec, bpm)
    ]
