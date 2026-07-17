#!/usr/bin/env python3
"""Compose logo marks from choreographed program traces."""

from __future__ import annotations

import re
from pathlib import Path

INK = "#1C1B1A"
PAPER = "#F7F6F3"
STROKE = 1.5

# Studio mockup blade trace — the product's own signature line (viewBox 600x320).
MOCKUP_PATH = (
    "M110 240 C 170 140, 118 84, 196 78 S 322 132, 352 96 "
    "S 462 58, 494 148 S 420 244, 344 224 S 214 292, 172 244"
)
MOCKUP_VIEWBOX = (600.0, 320.0)

# Element anchor positions on the mockup rink (jump / spin sites).
MOCKUP_NODES = [(197, 80), (494, 153), (345, 228), (172, 248)]


def _nums(tok: str) -> list[float]:
    return [float(x) for x in re.findall(r"-?\d*\.?\d+", tok)]


def transform_path(d: str, src_w: float, src_h: float, pad: float = 12.0) -> str:
    """Scale path to fit 100x100 emblem with padding."""
    xs: list[float] = []
    ys: list[float] = []
    for token in re.findall(r"[MLCSQTAZ][^MLCSQTAZ]*", d, flags=re.I):
        nums = _nums(token)
        for i, v in enumerate(nums):
            (xs if i % 2 == 0 else ys).append(v)
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    span_x = max_x - min_x or 1.0
    span_y = max_y - min_y or 1.0
    inner = 100.0 - 2 * pad
    scale = min(inner / span_x, inner / span_y)

    def map_xy(x: float, y: float) -> tuple[float, float]:
        nx = pad + (x - min_x) * scale
        ny = pad + (y - min_y) * scale
        return nx, ny

    out: list[str] = []
    for token in re.findall(r"[MLCSQTAZ][^MLCSQTAZ]*", d, flags=re.I):
        cmd = token[0].upper()
        nums = _nums(token)
        if cmd == "Z":
            out.append("Z")
            continue
        mapped: list[float] = []
        for i in range(0, len(nums), 2):
            x, y = map_xy(nums[i], nums[i + 1])
            mapped.extend([x, y])
        if cmd == "M":
            out.append(f"M {mapped[0]:.2f} {mapped[1]:.2f}")
        elif cmd == "C":
            out.append(
                f"C {mapped[0]:.2f} {mapped[1]:.2f}, {mapped[2]:.2f} {mapped[3]:.2f}, {mapped[4]:.2f} {mapped[5]:.2f}"
            )
        elif cmd == "S":
            out.append(f"S {mapped[0]:.2f} {mapped[1]:.2f}, {mapped[2]:.2f} {mapped[3]:.2f}")
        else:
            raise ValueError(f"unsupported cmd {cmd}")
    return " ".join(out)


def transform_point(x: float, y: float, d: str, src_w: float, src_h: float, pad: float = 12.0) -> tuple[float, float]:
    xs, ys = [], []
    for token in re.findall(r"[MLCSQTAZ][^MLCSQTAZ]*", d, flags=re.I):
        nums = _nums(token)
        for i, v in enumerate(nums):
            (xs if i % 2 == 0 else ys).append(v)
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    span_x = max_x - min_x or 1.0
    span_y = max_y - min_y or 1.0
    inner = 100.0 - 2 * pad
    scale = min(inner / span_x, inner / span_y)
    return pad + (x - min_x) * scale, pad + (y - min_y) * scale


def render(path_d: str, nodes: list[tuple[float, float]], *, background: bool) -> str:
    lines = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" role="img" aria-label="Edges emblem">',
    ]
    if background:
        lines.append(f'  <rect width="100" height="100" fill="{PAPER}"/>')
    lines.append(
        f'  <path d="{path_d}" stroke="{INK}" stroke-width="{STROKE}" '
        f'stroke-linecap="round" stroke-linejoin="round"/>'
    )
    if nodes:
        lines.append(f'  <g stroke="{INK}" stroke-width="{STROKE}" fill="none">')
        for x, y in nodes:
            lines.append(f'    <circle cx="{x:.2f}" cy="{y:.2f}" r="1.8"/>')
        lines.append("  </g>")
        lines.append(f'  <g fill="{INK}">')
        for x, y in nodes:
            lines.append(f'    <circle cx="{x:.2f}" cy="{y:.2f}" r="0.45"/>')
        lines.append("  </g>")
    lines.append("</svg>")
    return "\n".join(lines) + "\n"


def main() -> None:
    out = Path(__file__).resolve().parents[1] / "brand" / "logo"
    out.mkdir(parents=True, exist_ok=True)

    path_d = transform_path(MOCKUP_PATH, *MOCKUP_VIEWBOX)
    nodes = [transform_point(x, y, MOCKUP_PATH, *MOCKUP_VIEWBOX) for x, y in MOCKUP_NODES]

    (out / "mark-blade.svg").write_text(render(path_d, [], background=True), encoding="utf-8")
    (out / "mark-blade-nodes.svg").write_text(render(path_d, nodes, background=True), encoding="utf-8")
    (out / "mark.svg").write_text(render(path_d, nodes, background=False), encoding="utf-8")
    (out / "mark-transparent.svg").write_text(render(path_d, [], background=False), encoding="utf-8")

    # Remove generator noise from prior iteration.
    for stale in ("mark-program-map.svg", "mark-program-weave.svg", "mark-trace-a.svg", "mark-trace-b.svg"):
        (out / stale).unlink(missing_ok=True)

    print(f"[SUCCESS] Blade trace marks -> {out}")


if __name__ == "__main__":
    main()
