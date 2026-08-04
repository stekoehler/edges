#!/usr/bin/env python3
"""Ice coverage / stretch — Python reference (parity with app/src/lib/studio/iceCoverage.ts)."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

ICE_COVERAGE_ENGINE = "iceCoverage/v1"
RINK_LENGTH_M = 60.0
RINK_WIDTH_M = 30.0
DEFAULT_BLADE_WIDTH_M = 1.5
DEFAULT_CELL_SIZE_M = 0.5
DEFAULT_GLIDE_SPEED_MPS = 5.5
SNAP_THRESHOLD_M = 1.4
# Per-cell dwell cap for weightedFraction is derived from cell size / design speed, not flat —
# mirrors iceCoverage.ts's WEIGHTED_COVERAGE_CROSSING_MULTIPLIER. See that constant's comment for
# the calibration reasoning.
WEIGHTED_COVERAGE_CROSSING_MULTIPLIER = 2.0
# Mirrors iceCoverage.ts's ELEMENT_TYPE_DURATION_DEFAULTS.spin — near-stationary hold time
# deducted per required spin when estimating the realistic coverage ceiling.
SPIN_STATIONARY_SEC = 8.0
# Mirrors iceCoverage.ts's ROUTING_EFFICIENCY_ASSUMPTION — see that constant's comment for the
# reasoning (real choreography converges on center far more than a space-filling curve would).
ROUTING_EFFICIENCY_ASSUMPTION = 0.6

ICE_ZONE_IDS = ("tl", "tml", "tmr", "tr", "bl", "bml", "bmr", "br")


def _in_rink(x: float, y: float) -> bool:
    return abs(x) <= RINK_LENGTH_M / 2 and abs(y) <= RINK_WIDTH_M / 2


def ice_zone_at(x: float, y: float) -> str:
    half_l = RINK_LENGTH_M / 2
    col = 0 if x < -half_l / 2 else 1 if x < 0 else 2 if x < half_l / 2 else 3
    row = 0 if y >= 0 else 1
    return ICE_ZONE_IDS[row * 4 + col]


def _cubic_point(seg: dict[str, Any], t: float) -> tuple[float, float]:
    u = 1 - t
    p0, p1, p2, p3 = seg["p0"], seg["p1"], seg["p2"], seg["p3"]
    tt, uu = t * t, u * u
    uuu, ttt = uu * u, tt * t
    x = uuu * p0["x"] + 3 * uu * t * p1["x"] + 3 * u * tt * p2["x"] + ttt * p3["x"]
    y = uuu * p0["y"] + 3 * uu * t * p1["y"] + 3 * u * tt * p2["y"] + ttt * p3["y"]
    return x, y


def _cubic_length(seg: dict[str, Any], steps: int = 28) -> float:
    length = 0.0
    px, py = seg["p0"]["x"], seg["p0"]["y"]
    for i in range(1, steps + 1):
        x, y = _cubic_point(seg, i / steps)
        length += math.hypot(x - px, y - py)
        px, py = x, y
    return length


def _event_duration(event: dict[str, Any]) -> float:
    t = event.get("time") or {}
    if t.get("durationSec") is not None:
        return float(t["durationSec"])
    return 1.6 if event.get("kind") == "element" else 2.0


def _anchor_pos(event: dict[str, Any]) -> tuple[float, float] | None:
    exit_p = (event.get("exit") or {}).get("pos")
    entry_p = (event.get("entry") or {}).get("pos")
    p = exit_p or entry_p
    if not p:
        return None
    return float(p["x"]), float(p["y"])


def _events_by_time(events: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return sorted(events, key=lambda e: (e.get("time") or {}).get("startSec", 0))


def _find_event_at(pos: tuple[float, float], events: list[dict[str, Any]], exclude: str | None = None, thresh: float = SNAP_THRESHOLD_M) -> dict[str, Any] | None:
    best: tuple[float, dict[str, Any]] | None = None
    for e in events:
        if exclude and e.get("id") == exclude:
            continue
        for key in ("entry", "exit"):
            p = (e.get(key) or {}).get("pos")
            if not p:
                continue
            d = math.hypot(p["x"] - pos[0], p["y"] - pos[1])
            if d <= thresh and (best is None or d < best[0]):
                best = (d, e)
    return best[1] if best else None


def _path_connector_clips(events: list[dict[str, Any]], speed_mps: float) -> list[dict[str, Any]]:
    """Simplified clip list — one leg per pathCurve owner to snapped target."""
    clips: list[dict[str, Any]] = []
    ordered = _events_by_time(events)
    for e in events:
        curve = e.get("pathCurve") or {}
        segs = curve.get("segments") or []
        if not segs:
            continue
        last = segs[-1]["p3"]
        hit = _find_event_at((last["x"], last["y"]), events, e.get("id"), SNAP_THRESHOLD_M * 1.25)
        if not hit:
            continue
        from_id = e.get("id")
        to_id = hit.get("id")
        from_ev = next((x for x in ordered if x.get("id") == from_id), None)
        to_ev = next((x for x in ordered if x.get("id") == to_id), None)
        if not from_ev or not to_ev:
            continue
        from_end = (from_ev.get("time") or {}).get("startSec", 0) + _event_duration(from_ev)
        to_start = (to_ev.get("time") or {}).get("startSec", 0)
        gap = to_start - from_end
        if gap <= 0:
            continue
        leg_len = sum(_cubic_length(s) for s in segs)
        glide = leg_len / max(speed_mps, 0.1)
        clips.append(
            {
                "ownerEventId": from_id,
                "targetEventId": to_id,
                "pathOwnerEventId": e.get("id"),
                "dur": min(glide, gap),
                "segments": segs,
            }
        )
    return clips


def _sample_chain(segments: list[dict[str, Any]], total_sec: float) -> list[tuple[float, float, float]]:
    if not segments or total_sec <= 0:
        return []
    lengths = [_cubic_length(s) for s in segments]
    total_len = sum(lengths)
    if total_len <= 0:
        return []
    out: list[tuple[float, float, float]] = []
    steps = 12
    for i, seg in enumerate(segments):
        seg_sec = total_sec * (lengths[i] / total_len)
        step_dwell = seg_sec / (steps + 1)
        for j in range(steps + 1):
            x, y = _cubic_point(seg, j / steps)
            if _in_rink(x, y):
                out.append((x, y, step_dwell))
    return out


def _stamp_disc(grid: list[float], cols: int, rows: int, cell: float, x: float, y: float, radius: float, dwell: float) -> None:
    cx = (x + RINK_LENGTH_M / 2) / cell
    cy = (y + RINK_WIDTH_M / 2) / cell
    r = math.ceil(radius / cell)
    cx0, cy0 = int(cx), int(cy)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            gx, gy = cx0 + dx, cy0 + dy
            if gx < 0 or gy < 0 or gx >= cols or gy >= rows:
                continue
            px = (gx + 0.5) * cell - RINK_LENGTH_M / 2
            py = (gy + 0.5) * cell - RINK_WIDTH_M / 2
            if math.hypot(px - x, py - y) <= radius:
                grid[gy * cols + gx] += dwell


def _weighted_coverage_cap_sec(cell_size_m: float, speed_mps: float) -> float:
    """Mirrors iceCoverage.ts's weightedCoverageCapSec."""
    return (cell_size_m / max(speed_mps, 0.1)) * WEIGHTED_COVERAGE_CROSSING_MULTIPLIER


def _estimate_coverage_ceiling_fraction(
    music_duration_sec: float | None,
    required_spin_count: int,
    speed_mps: float,
    blade_width_m: float,
) -> float:
    """Realistic max achievable weightedFraction — mirrors iceCoverage.ts's
    estimateCoverageCeilingFraction; see that function's comment for the reasoning."""
    if music_duration_sec is None or music_duration_sec <= 0:
        return 1.0
    stationary_sec = required_spin_count * SPIN_STATIONARY_SEC
    available_glide_sec = max(0.0, music_duration_sec - stationary_sec)
    theoretical_max_m2 = available_glide_sec * speed_mps * blade_width_m
    rink_area = RINK_LENGTH_M * RINK_WIDTH_M
    return min(1.0, (theoretical_max_m2 * ROUTING_EFFICIENCY_ASSUMPTION) / rink_area)


def compute_ice_coverage(
    events: list[dict[str, Any]],
    *,
    speed_mps: float = DEFAULT_GLIDE_SPEED_MPS,
    blade_width_m: float = DEFAULT_BLADE_WIDTH_M,
    cell_size_m: float = DEFAULT_CELL_SIZE_M,
    music_duration_sec: float | None = None,
    required_spin_count: int = 0,
) -> dict[str, Any] | None:
    if not events:
        return None

    cols = math.ceil(RINK_LENGTH_M / cell_size_m)
    rows = math.ceil(RINK_WIDTH_M / cell_size_m)
    grid = [0.0] * (cols * rows)
    zone_dwell = {z: 0.0 for z in ICE_ZONE_IDS}
    samples: list[tuple[float, float, float]] = []

    ordered = _events_by_time(events)
    for e in ordered:
        pos = _anchor_pos(e)
        if pos and _in_rink(pos[0], pos[1]):
            samples.append((pos[0], pos[1], _event_duration(e)))

    clips = _path_connector_clips(events, speed_mps)
    path_pairs = max(0, len(ordered) - 1)

    for clip in clips:
        samples.extend(_sample_chain(clip["segments"], clip["dur"]))

    for e in events:
        segs = (e.get("pathCurve") or {}).get("segments") or []
        if not segs:
            continue
        if any(c["pathOwnerEventId"] == e.get("id") for c in clips):
            continue
        leg_len = sum(_cubic_length(s) for s in segs)
        samples.extend(_sample_chain(segs, leg_len / max(speed_mps, 0.1)))

    if not samples:
        return None

    radius = blade_width_m / 2
    # Raw dwell seconds — the real "time spent" figure, kept separate from the grid below, which
    # stamps each sample into every cell within blade-width radius (so a single sample's dwell is
    # counted several times over). That inflation is correct for the grid's own purpose (blade
    # sweep) but must never be used as zone_time's denominator, or the fractions stop summing to 1.
    raw_dwell_total = 0.0
    for x, y, dwell in samples:
        _stamp_disc(grid, cols, rows, cell_size_m, x, y, radius, dwell)
        zone_dwell[ice_zone_at(x, y)] += dwell
        raw_dwell_total += dwell

    touched = sum(1 for v in grid if v > 0)
    # Per-cell dwell capped before summing, so one long hold (a spin can pin several seconds into
    # a single cell) can't dominate the score — see _weighted_coverage_cap_sec.
    cap_sec = _weighted_coverage_cap_sec(cell_size_m, speed_mps)
    weighted_sum = sum(min(v, cap_sec) for v in grid)
    touch_fraction = touched / len(grid)
    weighted = weighted_sum / (cap_sec * len(grid))

    zone_time = {
        z: (zone_dwell[z] / raw_dwell_total if raw_dwell_total else 0) for z in ICE_ZONE_IDS
    }
    ents = [p for p in zone_time.values() if p > 0]
    balance = 0.0
    if len(ents) > 1:
        h = -sum(p * math.log(p) for p in ents)
        balance = h / math.log(len(ICE_ZONE_IDS))

    coverage_ceiling_fraction = _estimate_coverage_ceiling_fraction(
        music_duration_sec, required_spin_count, speed_mps, blade_width_m
    )
    weighted_of_ceiling = (
        min(1.0, weighted / coverage_ceiling_fraction) if coverage_ceiling_fraction > 0 else weighted
    )
    stretch_index = round(100 * (0.55 * weighted_of_ceiling + 0.45 * balance))
    path_coverage = len(clips) / path_pairs if path_pairs else 0.0

    return {
        "touchFraction": touch_fraction,
        "weightedFraction": weighted,
        "coverageCeilingFraction": coverage_ceiling_fraction,
        "balanceScore": balance,
        "stretchIndex": stretch_index,
        "pathCoverage": path_coverage,
        "zoneTime": zone_time,
        "totalDwellSec": raw_dwell_total,
        "bladeWidthM": blade_width_m,
        "engine": ICE_COVERAGE_ENGINE,
    }


def main() -> None:
    import sys

    from data_loader import load_profile_for_document

    path = Path(sys.argv[1])
    doc = json.loads(path.read_text())
    required_spin_count = 0
    try:
        required_spin_count = (load_profile_for_document(doc).get("spins") or {}).get("count") or 0
    except (KeyError, ValueError):
        pass
    result = compute_ice_coverage(
        doc.get("events") or [],
        music_duration_sec=(doc.get("music") or {}).get("durationSec"),
        required_spin_count=required_spin_count,
    )
    print(json.dumps(result))


if __name__ == "__main__":
    main()
