#!/usr/bin/env python3
"""Build favicon from samples/favicon-e.svg — tight width crop, black on white."""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SVG_IN = ROOT / "samples" / "favicon-e.svg"
FAVICON_OUT = ROOT / "app" / "public" / "favicon.svg"

# Screen-space stroke (px at 32×32). Round caps soften the tips.
STROKE_PX = 2.15
CANVAS = 32


def _path_d(svg: str) -> str:
    match = re.search(r'\bd="([^"]+)"', svg)
    if not match:
        raise SystemExit("[ERROR]: no path d= in favicon-e.svg")
    return match.group(1)


def _path_bounds(path_d: str) -> tuple[float, float, float, float]:
    nums = [float(x) for x in re.findall(r"-?\d+\.?\d*", path_d)]
    xs = nums[0::2]
    ys = nums[1::2]
    return min(xs), min(ys), max(xs), max(ys)


def main() -> None:
    if not SVG_IN.is_file():
        raise SystemExit(f"[ERROR]: missing {SVG_IN.relative_to(ROOT)}")

    path_d = _path_d(SVG_IN.read_text(encoding="utf-8"))
    x0, y0, x1, y1 = _path_bounds(path_d)
    width = x1 - x0
    height = y1 - y0
    if width <= 0 or height <= 0:
        raise SystemExit("[ERROR]: degenerate path bounds")

    # Width fills the canvas; vertical center only (no side padding).
    scale = CANVAS / width
    stroke = STROKE_PX / scale
    ty = (CANVAS - height * scale) / 2 - y0 * scale
    tx = -x0 * scale

    favicon = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {CANVAS} {CANVAS}" role="img" aria-label="EDGES">
  <rect width="{CANVAS}" height="{CANVAS}" fill="#ffffff"/>
  <g transform="translate({tx:.6f} {ty:.6f}) scale({scale:.6f})">
    <path
      d="{path_d}"
      fill="none"
      stroke="#000000"
      stroke-width="{stroke:.4f}"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </g>
</svg>
"""
    FAVICON_OUT.write_text(favicon, encoding="utf-8")
    print(f"[SUCCESS]: favicon → {FAVICON_OUT.relative_to(ROOT)} (stroke {STROKE_PX}px, width-fill)")


if __name__ == "__main__":
    main()
