"""Beat map math — parity with app/src/lib/music/beatMap.ts"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Sequence

DEFAULT_BEATS_PER_BAR = 4


@dataclass(frozen=True)
class BeatMapEntry:
    at_sec: float
    bpm: float
    beats_per_bar: int = DEFAULT_BEATS_PER_BAR


def normalize_beat_map(entries: Sequence[dict] | None) -> list[BeatMapEntry]:
    if not entries:
        return []
    out: list[BeatMapEntry] = []
    for raw in entries:
        bpm = float(raw.get("bpm", 0))
        if bpm <= 0:
            continue
        out.append(
            BeatMapEntry(
                at_sec=max(0.0, float(raw.get("atSec", 0))),
                bpm=bpm,
                beats_per_bar=int(raw.get("beatsPerBar") or DEFAULT_BEATS_PER_BAR),
            )
        )
    out.sort(key=lambda e: e.at_sec)
    return out


def default_beat_map(duration_sec: float, bpm: float = 120.0) -> list[BeatMapEntry]:
    if duration_sec <= 0:
        return []
    return [BeatMapEntry(at_sec=0.0, bpm=bpm, beats_per_bar=DEFAULT_BEATS_PER_BAR)]


def _segment_index(norm: list[BeatMapEntry], sec: float) -> int:
    if not norm:
        return -1
    idx = 0
    for i, seg in enumerate(norm):
        if seg.at_sec <= sec + 1e-9:
            idx = i
        else:
            break
    return idx


def _beats_between(norm: list[BeatMapEntry], from_sec: float, to_sec: float) -> float:
    if not norm or to_sec <= from_sec:
        return 0.0
    beats = 0.0
    t = from_sec
    while t < to_sec - 1e-9:
        idx = _segment_index(norm, t)
        seg = norm[idx]
        next_boundary = norm[idx + 1].at_sec if idx + 1 < len(norm) else float("inf")
        end = min(to_sec, next_boundary)
        beats += (end - t) * seg.bpm / 60.0
        t = end
    return beats


def beat_at_sec(sec: float, entries: Sequence[dict] | None) -> float:
    norm = normalize_beat_map(entries)
    if not norm or sec <= 0:
        return 0.0
    return _beats_between(norm, 0.0, sec)


def sec_at_beat(beat: float, entries: Sequence[dict] | None) -> float:
    norm = normalize_beat_map(entries)
    if not norm or beat <= 0:
        return 0.0
    remaining = beat
    t = 0.0
    for i, seg in enumerate(norm):
        seg_end = norm[i + 1].at_sec if i + 1 < len(norm) else float("inf")
        sec_per_beat = 60.0 / seg.bpm
        seg_dur = float("inf") if seg_end == float("inf") else seg_end - t
        beats_in_seg = float("inf") if seg_dur == float("inf") else seg_dur / sec_per_beat
        if remaining <= beats_in_seg + 1e-9:
            return t + remaining * sec_per_beat
        remaining -= beats_in_seg
        t = seg_end
    last = norm[-1]
    return t + remaining * (60.0 / last.bpm)


def snap_sec_to_beat(sec: float, entries: Sequence[dict] | None) -> float:
    norm = normalize_beat_map(entries)
    if not norm:
        return sec
    beat = beat_at_sec(sec, [{"atSec": e.at_sec, "bpm": e.bpm, "beatsPerBar": e.beats_per_bar} for e in norm])
    rounded = round(beat)
    return max(0.0, sec_at_beat(rounded, [{"atSec": e.at_sec, "bpm": e.bpm, "beatsPerBar": e.beats_per_bar} for e in norm]))
