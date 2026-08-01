#!/usr/bin/env python3
"""Build Rinkside PWA install icons from samples/favicon-e.svg — same blade-tracing
glyph as the favicon, heavier stroke so it reads at home-screen size, black on white.

Placeholder pass: ships install icons now instead of waiting on the glass/ice
renderer (docs/handoff/APP_ICON_RENDERER_HANDOFF.md, still open). Swap the PNGs
when that lands; this script is the generator, not the PNGs — never hand-edit them.

Requires `rsvg-convert` (present on this machine) to rasterize.
"""

from __future__ import annotations

import subprocess
from pathlib import Path

from generate_favicon import SVG_IN, _path_bounds, _path_d

ROOT = Path(__file__).resolve().parents[1]
ICONS_DIR = ROOT / "app" / "public" / "icons"
MANIFEST_OUT = ROOT / "app" / "public" / "manifest.rinkside.json"

CANVAS = 512
# Screen-space stroke at the 512 canvas. Was 44px (~2x the favicon's relative
# weight); reduced 40% per Stefan's call after previewing the first pass.
STROKE_PX = 26.4
# Inset from the canvas edge so OS corner-rounding / adaptive-icon masks don't
# clip the glyph's tips — the favicon fills edge-to-edge, an app icon can't.
MARGIN_FRAC = 0.14
BACKGROUND = "#ffffff"
FOREGROUND = "#000000"

# (filename, pixel size)
SIZES = [
    ("icon-192.png", 192),
    ("icon-512.png", 512),
    ("apple-touch-icon.png", 180),
]


def _build_svg(path_d: str) -> str:
    x0, y0, x1, y1 = _path_bounds(path_d)
    width = x1 - x0
    height = y1 - y0
    if width <= 0 or height <= 0:
        raise SystemExit("[ERROR]: degenerate path bounds")

    safe = CANVAS * (1 - 2 * MARGIN_FRAC)
    scale = safe / width
    stroke = STROKE_PX / scale
    tx = (CANVAS - width * scale) / 2 - x0 * scale
    ty = (CANVAS - height * scale) / 2 - y0 * scale

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {CANVAS} {CANVAS}" role="img" aria-label="EDGES">
  <rect width="{CANVAS}" height="{CANVAS}" fill="{BACKGROUND}"/>
  <g transform="translate({tx:.6f} {ty:.6f}) scale({scale:.6f})">
    <path
      d="{path_d}"
      fill="none"
      stroke="{FOREGROUND}"
      stroke-width="{stroke:.4f}"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </g>
</svg>
"""


def main() -> None:
    if not SVG_IN.is_file():
        raise SystemExit(f"[ERROR]: missing {SVG_IN.relative_to(ROOT)}")

    path_d = _path_d(SVG_IN.read_text(encoding="utf-8"))
    svg_source = _build_svg(path_d)

    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    source_svg = ICONS_DIR / "icon-source.svg"
    source_svg.write_text(svg_source, encoding="utf-8")

    for filename, size in SIZES:
        out = ICONS_DIR / filename
        result = subprocess.run(
            ["rsvg-convert", "-w", str(size), "-h", str(size), "-o", str(out), str(source_svg)],
            capture_output=True,
            text=True,
        )
        if result.returncode != 0:
            raise SystemExit(f"[ERROR]: rsvg-convert failed for {filename}: {result.stderr}")
        print(f"[SUCCESS]: {out.relative_to(ROOT)} ({size}x{size})")

    manifest = f"""{{
  "name": "EDGES Rinkside",
  "short_name": "Rinkside",
  "description": "Boards-side companion to EDGES Studio — sequence, map, and notes for a program.",
  "start_url": "/rinkside/",
  "scope": "/rinkside/",
  "display": "standalone",
  "background_color": "{BACKGROUND}",
  "theme_color": "{BACKGROUND}",
  "icons": [
    {{ "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" }},
    {{ "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" }}
  ]
}}
"""
    MANIFEST_OUT.write_text(manifest, encoding="utf-8")
    print(f"[SUCCESS]: {MANIFEST_OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
