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
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SOURCE = REPO / "app/public/demo/example.junior-ladies-fs.json"
OUTPUT = REPO / "app/src/landing/generated/program-trace.svg"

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
    out.append(
        f'<path class="rink-boards" d="{boards_path()}" fill="none" '
        f'stroke="{COLOR_BOARDS}" stroke-width="2"/>'
    )

    # Markings: centre line + the two blue lines.
    for xm, cls in ((0.0, "rink-center"), (-BLUE_LINE_OFFSET_M, "rink-blue"), (BLUE_LINE_OFFSET_M, "rink-blue")):
        half = vertical_line_extent(xm)
        top = to_svg(xm, half)
        bottom = to_svg(xm, -half)
        out.append(
            f'<line class="{cls}" x1="{fmt(top[0])}" y1="{fmt(top[1])}" '
            f'x2="{fmt(bottom[0])}" y2="{fmt(bottom[1])}"/>'
        )

    out.append('<g class="traces">')
    order = 0
    for event in events:
        d = path_d(event)
        if not d:
            continue
        element = event.get("element") or {}
        color = trace_color(event["kind"], bool(element))
        start = event["time"]["startSec"]
        out.append(
            f'<path class="trace" data-order="{order}" data-kind="{event["kind"]}" '
            f'data-start="{fmt(start / duration)}" '
            f'stroke="{color}" pathLength="1" d="{d}"/>'
        )
        order += 1
    out.append("</g>")

    # Element markers — the codes a coach actually reads. Transitions (Ro, Tw, Ch, …) also carry
    # codes, but at landing-page scale their labels collide; the scored elements are the story.
    out.append('<g class="markers">')
    for event in events:
        if event["kind"] != "element":
            continue
        element = event.get("element") or {}
        code = element.get("code")
        if not code:
            continue
        pos = (event.get("entry") or {}).get("pos")
        if not pos:
            continue
        cx, cy = to_svg(pos["x"], pos["y"])
        start = event["time"]["startSec"]
        out.append(
            f'<g class="marker" data-kind="{event["kind"]}" '
            f'data-start="{fmt(start / duration)}">'
            f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="7"/>'
            f'<text x="{fmt(cx + 12)}" y="{fmt(cy + 4)}">{code}</text>'
            f"</g>"
        )
    out.append("</g>")

    out.append("</svg>")
    return "\n".join(out) + "\n"


def main() -> None:
    print(f"[START]: Reading demo program from {SOURCE.relative_to(REPO)}...")
    svg = build()
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(svg, encoding="utf-8")
    traces = svg.count('class="trace"')
    markers = svg.count('class="marker"')
    print(f"[PROGRESS]: {traces} path traces, {markers} element markers.")
    print(f"[SUCCESS]: Wrote {OUTPUT.relative_to(REPO)} ({len(svg):,} bytes).")


if __name__ == "__main__":
    main()
