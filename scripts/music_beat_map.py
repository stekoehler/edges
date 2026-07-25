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
    beat_offset_sec: float | None = None


def beat_offset_sec(entries: Sequence[dict] | None) -> float:
    norm = normalize_beat_map(entries)
    if not norm:
        return 0.0
    raw = norm[0].beat_offset_sec
    if raw is None or raw < 0:
        return 0.0
    return raw


def normalize_beat_map(entries: Sequence[dict] | None) -> list[BeatMapEntry]:
    if not entries:
        return []
    out: list[BeatMapEntry] = []
    for raw in entries:
        bpm = float(raw.get("bpm", 0))
        if bpm <= 0:
            continue
        offset_raw = raw.get("beatOffsetSec")
        offset = None
        if offset_raw is not None:
            offset = max(0.0, float(offset_raw))
        out.append(
            BeatMapEntry(
                at_sec=max(0.0, float(raw.get("atSec", 0))),
                bpm=bpm,
                beats_per_bar=int(raw.get("beatsPerBar") or DEFAULT_BEATS_PER_BAR),
                beat_offset_sec=offset,
            )
        )
    out.sort(key=lambda e: e.at_sec)
    if not out:
        return []
    first_offset = out[0].beat_offset_sec
    cleaned: list[BeatMapEntry] = []
    for i, entry in enumerate(out):
        cleaned.append(
            BeatMapEntry(
                at_sec=entry.at_sec,
                bpm=entry.bpm,
                beats_per_bar=entry.beats_per_bar,
                beat_offset_sec=first_offset if i == 0 and first_offset is not None else None,
            )
        )
    return cleaned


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
    offset = beat_offset_sec([_entry_dict(e) for e in norm])
    beats = 0.0
    t = from_sec
    if t < offset:
        t = offset
    if t >= to_sec:
        return 0.0
    while t < to_sec - 1e-9:
        idx = _segment_index(norm, t)
        seg = norm[idx]
        count_start = max(seg.at_sec, offset) if idx == 0 else seg.at_sec
        if t < count_start:
            t = count_start
        if t >= to_sec:
            break
        next_boundary = norm[idx + 1].at_sec if idx + 1 < len(norm) else float("inf")
        end = min(to_sec, next_boundary)
        beats += (end - t) * seg.bpm / 60.0
        t = end
    return beats


def _entry_dict(entry: BeatMapEntry) -> dict:
    out: dict = {
        "atSec": entry.at_sec,
        "bpm": entry.bpm,
        "beatsPerBar": entry.beats_per_bar,
    }
    if entry.beat_offset_sec is not None:
        out["beatOffsetSec"] = entry.beat_offset_sec
    return out


def beat_at_sec(sec: float, entries: Sequence[dict] | None) -> float:
    norm = normalize_beat_map(entries)
    if not norm or sec <= 0:
        return 0.0
    return _beats_between(norm, 0.0, sec)


def sec_at_beat(beat: float, entries: Sequence[dict] | None) -> float:
    norm = normalize_beat_map(entries)
    if not norm:
        return 0.0
    offset = beat_offset_sec(entries)
    if beat <= 0:
        return offset
    remaining = beat
    for i, seg in enumerate(norm):
        seg_end = norm[i + 1].at_sec if i + 1 < len(norm) else float("inf")
        sec_per_beat = 60.0 / seg.bpm
        count_start = max(seg.at_sec, offset) if i == 0 else seg.at_sec
        seg_dur = float("inf") if seg_end == float("inf") else seg_end - count_start
        beats_in_seg = float("inf") if seg_dur == float("inf") else seg_dur / sec_per_beat
        if remaining <= beats_in_seg + 1e-9:
            return count_start + remaining * sec_per_beat
        remaining -= beats_in_seg
    last = norm[-1]
    last_start = max(last.at_sec, offset) if len(norm) == 1 else last.at_sec
    return last_start + remaining * (60.0 / last.bpm)


def snap_sec_to_beat(sec: float, entries: Sequence[dict] | None) -> float:
    norm = normalize_beat_map(entries)
    if not norm:
        return sec
    dicts = [_entry_dict(e) for e in norm]
    beat = beat_at_sec(sec, dicts)
    rounded = round(beat)
    return max(0.0, sec_at_beat(rounded, dicts))
