"""Render the bundled demo program's real path geometry as a static SVG for the landing page.

The landing page shows the actual `example.junior-ladies-fs` program rather than a screenshot:
same bezier segments the Studio canvas draws, same rink geometry, same category colors. Paths are
emitted in program order with a normalized `pathLength` so the landing script can draw them on in
sequence.

Run:  uv run python scripts/build_landing_trace.py
Output is generated — never hand-edit it, fix this script instead.
"""

from __future__ import annotations

import json
import math
import random
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SOURCE = REPO / "app/public/demo/example.junior-ladies-fs.json"
OUTPUT = REPO / "app/src/landing/generated/program-trace.svg"
SCRATCHES = REPO / "app/src/landing/generated/ice-scratches.svg"
SCRATCH_COUNT = 170

# Mirrors app/src/lib/rink/sheet-geometry.ts — keep in sync if the sheet spec ever changes.
RINK_LENGTH_M = 60.0
RINK_WIDTH_M = 30.0
CORNER_RADIUS_M = 8.0
BLUE_LINE_OFFSET_M = 15.0

SCALE = 20.0  # px per rink metre → 1200 x 600 viewBox
WIDTH = RINK_LENGTH_M * SCALE
HEIGHT = RINK_WIDTH_M * SCALE

# Mirrors app/src/generated/theme.css category anchors.
COLOR_JUMP = "#32ade6"
COLOR_STEP = "#64d6ce"
COLOR_EMBER = "#ff3b30"
COLOR_BOARDS = "#d8e4f3"


def to_svg(x: float, y: float) -> tuple[float, float]:
    """Rink metres (origin center, y up) → SVG px (y down). Mirrors lib/rink/coords.ts:toSvg."""
    return (x + RINK_LENGTH_M / 2) * SCALE, (RINK_WIDTH_M / 2 - y) * SCALE


def fmt(value: float) -> str:
    return f"{value:.2f}".rstrip("0").rstrip(".")


def path_d(event: dict) -> str | None:
    """Bezier segments → an SVG path. Mirrors lib/rink/coords.ts:pathToSvgD."""
    curve = event.get("pathCurve") or {}
    segments = curve.get("segments") or []
    if curve.get("kind") != "bezier" or not segments:
        return None
    parts: list[str] = []
    for seg in segments:
        p0 = to_svg(seg["p0"]["x"], seg["p0"]["y"])
        p1 = to_svg(seg["p1"]["x"], seg["p1"]["y"])
        p2 = to_svg(seg["p2"]["x"], seg["p2"]["y"])
        p3 = to_svg(seg["p3"]["x"], seg["p3"]["y"])
        if not parts:
            parts.append(f"M {fmt(p0[0])} {fmt(p0[1])}")
        parts.append(
            f"C {fmt(p1[0])} {fmt(p1[1])} {fmt(p2[0])} {fmt(p2[1])} {fmt(p3[0])} {fmt(p3[1])}"
        )
    return " ".join(parts)


def curve_length(event: dict) -> float:
    """Rough arc length of an event's path, by sampling each cubic. Only used for ranking."""
    curve = event.get("pathCurve") or {}
    segments = curve.get("segments") or []
    total = 0.0
    for seg in segments:
        pts = [seg["p0"], seg["p1"], seg["p2"], seg["p3"]]
        prev = None
        for i in range(17):
            t = i / 16
            u = 1 - t
            x = (
                u**3 * pts[0]["x"]
                + 3 * u * u * t * pts[1]["x"]
                + 3 * u * t * t * pts[2]["x"]
                + t**3 * pts[3]["x"]
            )
            y = (
                u**3 * pts[0]["y"]
                + 3 * u * u * t * pts[1]["y"]
                + 3 * u * t * t * pts[2]["y"]
                + t**3 * pts[3]["y"]
            )
            if prev is not None:
                total += ((x - prev[0]) ** 2 + (y - prev[1]) ** 2) ** 0.5
            prev = (x, y)
    return total


# The landing page opens on an ambient ice field — a handful of long, calm tracings behind the
# wordmark — and then morphs those exact lines into this program's glide paths as the sheet
# arrives. The longest paths are the ones marked: they read as a field rather than as legible
# choreography, and they have the most room to swirl on the way in.
AMBIENT_COUNT = 7  # one per SWEEP_BASELINES entry

# The decorative sweep each ambient path starts as, in rink coordinates. The rink's 1200x600
# viewBox fills roughly the width of the viewport at that point in the reel, so a sweep has to run
# well past the boards in x, and cover more than the sheet's height in y, to read as an open field
# rather than as lines already sitting on a rink. Tuned against the hand-drawn `<g id="field">` the
# hero used to carry.
# Authored across the sheet's own width; main.ts widens it about the centre to cover the viewport
# exactly (see `sweepScale`). The sheet is capped at ~1460 px on screen however wide the display
# is, so a span baked in here would either stop short of the edges on a large monitor or paint
# thousands of pixels past them on a small one.
SWEEP_X0, SWEEP_X1 = 0.0, 1200.0
# Where each line sits, top to bottom. Five run behind the wordmark, which needs something to bend;
# two run along the foot of the frame. The gap is the headline: lines through it read as strikeouts.
SWEEP_BASELINES = (-20.0, 60.0, 125.0, 190.0, 245.0, 640.0, 705.0)
SWEEP_AMP = 40.0
# Cycles across the authored span. The runtime stretch widens the wavelength with it, which is what
# keeps the field looking the same at any display width.
SWEEP_CYCLES = 1.0
# A cubic renders about half a wave faithfully and no more, so a sweep gets at most half a cycle
# per segment it is allowed. A one-segment sweep therefore bows once across the whole frame while
# a four-segment one undulates — which is the variety the hand-drawn field had. Forcing every
# sweep to the same cycle count instead makes the short ones ruler-straight.
SWEEP_CYCLES_PER_SEGMENT = 0.5


def sweep_d(index: int, segments: int) -> str:
    """A gentle horizontal ice tracing with exactly `segments` cubics.

    Matching the segment count of the real path it will become is the whole trick: two paths with
    the same structure interpolate control point by control point, so the morph needs no path
    matching at runtime — just a lerp. Deterministic; the variation comes from the index, never
    from randomness, so regenerating produces the same field.
    """
    y_base = SWEEP_BASELINES[index]
    # Vary amplitude and phase per line so they cross rather than run as parallel rails.
    amp = SWEEP_AMP * (0.62 + 0.38 * ((index * 3) % 5) / 4)
    phase = (index * 2.399) % (2 * math.pi)
    cycles = min(
        SWEEP_CYCLES * (0.75 + 0.5 * ((index * 2) % 3) / 2),
        segments * SWEEP_CYCLES_PER_SEGMENT,
    )
    span = SWEEP_X1 - SWEEP_X0
    omega = cycles * 2 * math.pi / span

    def y_at(x: float) -> float:
        return y_base + amp * math.sin(phase + omega * (x - SWEEP_X0))

    def slope_at(x: float) -> float:
        return amp * omega * math.cos(phase + omega * (x - SWEEP_X0))

    step = span / segments
    parts = [f"M {fmt(SWEEP_X0)} {fmt(y_at(SWEEP_X0))}"]
    for i in range(segments):
        xa = SWEEP_X0 + step * i
        xb = xa + step
        # Hermite → Bezier: the inner control points sit a third of the span along the tangent.
        p1 = (xa + step / 3, y_at(xa) + slope_at(xa) * step / 3)
        p2 = (xb - step / 3, y_at(xb) - slope_at(xb) * step / 3)
        parts.append(
            f"C {fmt(p1[0])} {fmt(p1[1])} {fmt(p2[0])} {fmt(p2[1])} {fmt(xb)} {fmt(y_at(xb))}"
        )
    return " ".join(parts)


def ice_scratches() -> str:
    """Skated-on ice: faint blade cuts over the whole frame, seeded so a rebuild is identical."""
    rng = random.Random(1892)
    cuts = []
    for _ in range(SCRATCH_COUNT):
        x, y = rng.uniform(-100, 1700), rng.uniform(-60, 1060)
        length = rng.uniform(60, 420)
        heading = rng.gauss(0.08, 0.5)
        bend = rng.uniform(-0.22, 0.22) * length
        dx, dy = math.cos(heading) * length, math.sin(heading) * length
        mx, my = dx / 2 - math.sin(heading) * bend, dy / 2 + math.cos(heading) * bend
        shade = "#fff" if rng.random() < 0.62 else "#7fa9d3"
        cuts.append(
            f'<path d="M{x:.0f} {y:.0f}q{mx:.0f} {my:.0f} {dx:.0f} {dy:.0f}" stroke="{shade}" '
            f'stroke-width="{rng.uniform(0.5, 1.5):.1f}" opacity="{rng.uniform(0.2, 0.75):.2f}"/>'
        )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" '
        'preserveAspectRatio="xMidYMid slice" fill="none" stroke-linecap="round">'
        + "".join(cuts)
        + "</svg>\n"
    )


def trace_color(kind: str, has_element: bool) -> str:
    """Mirrors lib/rink/coords.ts:eventColor, resolved to literal hex for a standalone asset."""
    if has_element:
        return COLOR_JUMP
    if kind == "theatrical":
        return COLOR_EMBER
    return COLOR_STEP


def boards_path() -> str:
    """Rounded 60x30 sheet, ISU 8 m corner radius."""
    r = CORNER_RADIUS_M * SCALE
    return (
        f"M {fmt(r)} 0 H {fmt(WIDTH - r)} A {fmt(r)} {fmt(r)} 0 0 1 {fmt(WIDTH)} {fmt(r)} "
        f"V {fmt(HEIGHT - r)} A {fmt(r)} {fmt(r)} 0 0 1 {fmt(WIDTH - r)} {fmt(HEIGHT)} "
        f"H {fmt(r)} A {fmt(r)} {fmt(r)} 0 0 1 0 {fmt(HEIGHT - r)} "
        f"V {fmt(r)} A {fmt(r)} {fmt(r)} 0 0 1 {fmt(r)} 0 Z"
    )


def vertical_line_extent(xm: float) -> float:
    """Half-height of a vertical marking at `xm`, clipped to the rounded boards."""
    half_length = RINK_LENGTH_M / 2
    half_width = RINK_WIDTH_M / 2
    r = CORNER_RADIUS_M
    ax = abs(xm)
    if ax <= half_length - r:
        return half_width
    dx = ax - (half_length - r)
    return (half_width - r) + (r * r - dx * dx) ** 0.5


def build() -> str:
    doc = json.loads(SOURCE.read_text(encoding="utf-8"))
    events = sorted(doc["events"], key=lambda e: e["time"]["startSec"])
    duration = doc["music"]["durationSec"]

    out: list[str] = []
    out.append(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(WIDTH)} {fmt(HEIGHT)}" '
        f'fill="none" role="img" '
        f'aria-label="The bundled demo program: a junior ladies free skate laid out on the rink">'
    )

    out.append(f'<path class="rink-ice" d="{boards_path()}"/>')
    # `pathLength="1"` on the boards and the markings lets the landing page draw the sheet itself
    # as a stroke, in the same language as the program that lands on it.
    out.append(
        f'<path class="rink-boards" d="{boards_path()}" fill="none" pathLength="1" '
        f'stroke="{COLOR_BOARDS}" stroke-width="2"/>'
    )

    # Markings: centre line + the two blue lines.
    for xm, cls in ((0.0, "rink-center"), (-BLUE_LINE_OFFSET_M, "rink-blue"), (BLUE_LINE_OFFSET_M, "rink-blue")):
        half = vertical_line_extent(xm)
        top = to_svg(xm, half)
        bottom = to_svg(xm, -half)
        out.append(
            f'<line class="{cls}" pathLength="1" x1="{fmt(top[0])}" y1="{fmt(top[1])}" '
            f'x2="{fmt(bottom[0])}" y2="{fmt(bottom[1])}"/>'
        )

    drawable = [e for e in events if path_d(e)]
    longest = sorted(drawable, key=curve_length, reverse=True)[:AMBIENT_COUNT]
    # Field order runs down the sheet, not by length, so the sweeps fan out evenly.
    ambient = {
        id(e): i
        for i, e in enumerate(sorted(longest, key=lambda e: -(e["entry"] or {}).get("pos", {}).get("y", 0)))
    }

    out.append('<g class="traces">')
    for order, event in enumerate(drawable):
        element = event.get("element") or {}
        color = trace_color(event["kind"], bool(element))
        start = event["time"]["startSec"]
        d = path_d(event)
        extra = f' style="--kind-c:{color}"'
        if id(event) in ambient:
            segments = len((event["pathCurve"] or {}).get("segments") or [])
            sweep = sweep_d(ambient[id(event)], segments)
            extra += f' data-ambient="1" data-d0="{sweep}"'
        out.append(
            f'<path class="trace" data-order="{order}" data-kind="{event["kind"]}" '
            f'data-start="{fmt(start / duration)}"{extra} '
            f'stroke="{color}" pathLength="1" d="{d}"/>'
        )
    out.append("</g>")

    # Markers, in three tiers — the same distinction Studio makes between what is scored, what
    # connects it, and what is performed but carries no edge:
    #
    #   element     scored element, labelled with the code a coach actually reads
    #   step        turn or step: a small solid node. 9 more labels would collide with the 12 that
    #               carry the story, but without them the paths run into nothing at each junction
    #   choreo /    expressive beats — choreographic sequences, theatrical beats and poses. They
    #   theatrical  have no code by design, so they get a hollow ring: present on the ice, not part
    #   / pose      of the technical score.
    MARKER_TIERS = {
        "element": ("marker", 7),
        "step": ("marker marker-node", 4),
        "choreo": ("marker marker-beat", 5),
        "theatrical": ("marker marker-beat", 5),
        "pose": ("marker marker-beat", 4),
    }

    element_spots = [
        to_svg(e["entry"]["pos"]["x"], e["entry"]["pos"]["y"]) for e in events if e["kind"] == "element"
    ]
    out.append('<g class="markers">')
    for event in events:
        element = event.get("element") or {}
        code = element.get("code")
        pos = (event.get("entry") or {}).get("pos")
        kind = event["kind"]
        tier = MARKER_TIERS.get(kind)
        if not pos or tier is None:
            continue
        # A step without a code is just path, not a notated turn.
        if kind == "step" and not code:
            continue
        cls, radius = tier
        cx, cy = to_svg(pos["x"], pos["y"])
        start = event["time"]["startSec"]
        color = trace_color(kind, bool(element))
        # A label runs right from its marker; lift it when another element sits in its way.
        crowded = any(0 < x - cx < 110 and abs(y - cy) < 30 for x, y in element_spots)
        label = (
            f'<text x="{fmt(cx + 12)}" y="{fmt(cy - 12 if crowded else cy + 4)}">{code}</text>'
            if kind == "element" and code
            else ""
        )
        out.append(
            f'<g class="{cls}" data-kind="{kind}" data-start="{fmt(start / duration)}" '
            f'style="--kind-c:{color}">'
            f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="{radius}"/>'
            f"{label}</g>"
        )
    out.append("</g>")

    out.append("</svg>")
    return "\n".join(out) + "\n"


def main() -> None:
    print(f"[START]: Reading demo program from {SOURCE.relative_to(REPO)}...")
    svg = build()
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(svg, encoding="utf-8")
    SCRATCHES.write_text(ice_scratches(), encoding="utf-8")
    traces = svg.count('class="trace"')
    labelled = svg.count('class="marker"')
    nodes = svg.count('class="marker marker-node"')
    beats = svg.count('class="marker marker-beat"')
    ambient = svg.count('data-ambient="1"')
    print(
        f"[PROGRESS]: {traces} path traces ({ambient} ambient), {labelled} labelled elements, "
        f"{nodes} turn nodes, {beats} expressive beats."
    )
    print(f"[SUCCESS]: Wrote {OUTPUT.relative_to(REPO)} ({len(svg):,} bytes).")


if __name__ == "__main__":
    main()
