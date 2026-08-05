#!/usr/bin/env python3
"""Build the EDGES install icons from samples/favicon-e.svg — the opening **e** as an icy
glass tube on a deep iridescent ground.

Two things this pass fixes over the flat black-on-white placeholder it replaces:

**Dark mode.** iOS 18 derives Dark and Clear home-screen icon appearances itself, and Safari
gives a web app no way to supply its own. A light icon therefore gets darkened *with* its glyph
and goes muddy — Stefan's report was "a dark grey e on a black background". The ground here is
dark to begin with and the glyph is luminous, so the derivation has nothing left to ruin.
Set `LIGHT_GROUND = True` to go back to a pale frost.

**Tracing wobble.** The source path is hand-traced, so its cubic segments meet at slight kinks.
`smooth_path` aligns the control handles either side of each interior anchor without moving the
anchors, which takes the lumps out while leaving the letterform exactly where it was drawn.

No SVG filters beyond a blur: `rsvg-convert` renders the lighting-based ones inconsistently, so
the glass is built from stacked strokes instead — a wide body under a narrower core under a thin
rim. That reads as a lit tube at 512 and still holds together at 64.

Run:  uv run python scripts/generate_app_icons.py
Output is generated — never hand-edit the PNGs, fix this script instead.
"""

from __future__ import annotations

import math
import re
import subprocess
from pathlib import Path

from generate_favicon import SVG_IN, _path_bounds, _path_d

ROOT = Path(__file__).resolve().parents[1]
ICONS_DIR = ROOT / "app" / "public" / "icons"
MANIFEST_OUT = ROOT / "app" / "public" / "manifest.rinkside.json"

CANVAS = 1024
# Screen-space stroke of the glass body at the 1024 canvas.
STROKE_PX = 62.0
# Inset from the canvas edge so OS corner-rounding / adaptive-icon masks don't clip the tips.
MARGIN_FRAC = 0.15
# 0 = leave the traced path alone, 1 = fully align every interior joint's handles.
SMOOTH = 0.75

LIGHT_GROUND = False
GROUND_BASE = "#f4f4f6" if LIGHT_GROUND else "#0a1420"

# The manifest's colours track the *app*, not the icon. `background_color` is the splash screen
# shown while Rinkside loads, and Rinkside loads light — matching it to a dark icon ground gives a
# dark splash that flashes white the moment the app paints, and contradicts the `theme-color` meta
# in app/rinkside/index.html. Keep these two in step with each other, not with the artwork.
APP_COLOR = "#ffffff"

SIZES = [
    ("icon-192.png", 192),
    ("icon-512.png", 512),
    ("apple-touch-icon.png", 180),
]


# ── path smoothing ──────────────────────────────────────────────────────────

Point = tuple[float, float]


def parse_cubics(path_d: str) -> tuple[Point, list[tuple[Point, Point, Point]]]:
    """`M x y C ...` → start point plus a list of (control1, control2, end) triples."""
    nums = [float(n) for n in re.findall(r"-?\d+\.?\d*(?:e-?\d+)?", path_d)]
    if len(nums) < 8 or (len(nums) - 2) % 6 != 0:
        raise SystemExit("[ERROR]: expected `M x y` followed by whole cubic segments")
    start = (nums[0], nums[1])
    segments = [
        ((nums[i], nums[i + 1]), (nums[i + 2], nums[i + 3]), (nums[i + 4], nums[i + 5]))
        for i in range(2, len(nums), 6)
    ]
    return start, segments


def smooth_path(start: Point, segments: list[tuple[Point, Point, Point]], strength: float):
    """Give every interior anchor a single tangent direction (G1 continuity).

    The anchors do not move — only the two control handles that meet at each one are rotated
    onto a shared tangent, keeping their original lengths. That removes the visible corner a
    hand-traced path leaves at each joint without redrawing the glyph.
    """
    if strength <= 0 or len(segments) < 2:
        return start, segments

    anchors = [start] + [seg[2] for seg in segments]
    out = [list(seg) for seg in segments]

    for i in range(1, len(anchors) - 1):
        prev_pt, here, next_pt = anchors[i - 1], anchors[i], anchors[i + 1]
        # Catmull-Rom tangent: the chord across the neighbours.
        tx, ty = next_pt[0] - prev_pt[0], next_pt[1] - prev_pt[1]
        length = math.hypot(tx, ty)
        if length == 0:
            continue
        tx, ty = tx / length, ty / length

        incoming = out[i - 1][1]  # control2 of the segment arriving at `here`
        outgoing = out[i][0]  # control1 of the segment leaving `here`

        r_in = math.hypot(incoming[0] - here[0], incoming[1] - here[1])
        r_out = math.hypot(outgoing[0] - here[0], outgoing[1] - here[1])

        aligned_in = (here[0] - tx * r_in, here[1] - ty * r_in)
        aligned_out = (here[0] + tx * r_out, here[1] + ty * r_out)

        out[i - 1][1] = (
            incoming[0] + (aligned_in[0] - incoming[0]) * strength,
            incoming[1] + (aligned_in[1] - incoming[1]) * strength,
        )
        out[i][0] = (
            outgoing[0] + (aligned_out[0] - outgoing[0]) * strength,
            outgoing[1] + (aligned_out[1] - outgoing[1]) * strength,
        )

    return start, [tuple(seg) for seg in out]


def to_path_d(start: Point, segments) -> str:
    def f(v: float) -> str:
        return f"{v:.4f}".rstrip("0").rstrip(".")

    parts = [f"M {f(start[0])} {f(start[1])}"]
    for c1, c2, end in segments:
        parts.append(
            f"C {f(c1[0])} {f(c1[1])} {f(c2[0])} {f(c2[1])} {f(end[0])} {f(end[1])}"
        )
    return " ".join(parts)


def max_joint_kink(start: Point, segments) -> float:
    """Largest tangent discontinuity at an interior joint, in degrees — the wobble metric."""
    anchors = [start] + [seg[2] for seg in segments]
    worst = 0.0
    for i in range(1, len(anchors) - 1):
        here = anchors[i]
        incoming = segments[i - 1][1]
        outgoing = segments[i][0]
        a = math.atan2(here[1] - incoming[1], here[0] - incoming[0])
        b = math.atan2(outgoing[1] - here[1], outgoing[0] - here[0])
        diff = abs(math.degrees(a - b)) % 360
        worst = max(worst, min(diff, 360 - diff))
    return worst


# ── the icon ────────────────────────────────────────────────────────────────

def ground_svg() -> str:
    """Prism iridescent, over a deep ice base so iOS's dark derivation has nothing to spoil.

    Same spectral sweep and corner pools as docs/handoff/app-icon/background-prism-iridescent.svg,
    re-based dark. Alpha compositing only — no `mix-blend-mode`, which librsvg does not apply
    consistently.
    """
    # Low alpha on purpose. The spectral sweep is a shimmer *in* deep ice, not a rainbow: pushed
    # far enough to read the hues individually and it stops looking like the Prism theme and
    # starts looking like a stock gradient — and it turns to mush at 64px.
    base, sheen_a, pool_a = GROUND_BASE, *((0.26, 0.30) if LIGHT_GROUND else (0.20, 0.26))

    stops = "".join(
        f'<stop offset="{off}%" stop-color="hsla({hue}, 92%, 62%, {sheen_a * mul:.3f})"/>'
        for off, hue, mul in [
            (0, 283, 0.25),
            (16, 343, 0.55),
            (33, 43, 0.85),
            (50, 103, 1.0),
            (67, 163, 0.9),
            (84, 223, 0.6),
            (100, 283, 0.3),
        ]
    )
    return f"""  <defs>
    <linearGradient id="sheen" x1="0.106" y1="0.192" x2="0.894" y2="0.808">{stops}</linearGradient>
    <radialGradient id="pool" cx="94%" cy="8%" r="78%">
      <stop offset="0%" stop-color="rgba(255,255,255,{pool_a})"/>
      <stop offset="34%" stop-color="rgba(214,230,255,{pool_a * 0.35:.3f})"/>
      <stop offset="76%" stop-color="rgba(214,230,255,0)"/>
    </radialGradient>
    <radialGradient id="rose" cx="4%" cy="58%" r="70%">
      <stop offset="0%" stop-color="rgba(255,168,208,{pool_a * 0.6:.3f})"/>
      <stop offset="100%" stop-color="rgba(255,168,208,0)"/>
    </radialGradient>
    <linearGradient id="tube" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f2fbff"/>
      <stop offset="46%" stop-color="#cfe9fb"/>
      <stop offset="100%" stop-color="#8fc4e6"/>
    </linearGradient>
    <filter id="soften" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="{CANVAS * 0.012:.2f}"/>
    </filter>
  </defs>
  <rect width="{CANVAS}" height="{CANVAS}" fill="{base}"/>
  <rect width="{CANVAS}" height="{CANVAS}" fill="url(#rose)"/>
  <rect width="{CANVAS}" height="{CANVAS}" fill="url(#sheen)"/>
  <rect width="{CANVAS}" height="{CANVAS}" fill="url(#pool)"/>
"""


def _build_svg(path_d: str, stroke: float, transform: str) -> str:
    """Glass tube: a soft cast shadow, the body, a lit core, a thin top rim."""
    shadow = f"""    <path d="{path_d}" fill="none" stroke="rgba(4,12,24,0.55)"
      stroke-width="{stroke * 1.06:.4f}" stroke-linecap="round" stroke-linejoin="round"
      transform="translate(0 {stroke * 0.16:.4f})" filter="url(#soften)"/>"""
    body = f"""    <path d="{path_d}" fill="none" stroke="url(#tube)"
      stroke-width="{stroke:.4f}" stroke-linecap="round" stroke-linejoin="round"/>"""
    core = f"""    <path d="{path_d}" fill="none" stroke="rgba(255,255,255,0.72)"
      stroke-width="{stroke * 0.34:.4f}" stroke-linecap="round" stroke-linejoin="round"
      transform="translate(0 {-stroke * 0.17:.4f})"/>"""
    rim = f"""    <path d="{path_d}" fill="none" stroke="rgba(255,255,255,0.95)"
      stroke-width="{stroke * 0.11:.4f}" stroke-linecap="round" stroke-linejoin="round"
      transform="translate(0 {-stroke * 0.29:.4f})"/>"""

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {CANVAS} {CANVAS}" role="img" aria-label="EDGES">
{ground_svg()}  <g transform="{transform}">
{shadow}
{body}
{core}
{rim}
  </g>
</svg>
"""


def main() -> None:
    if not SVG_IN.is_file():
        raise SystemExit(f"[ERROR]: missing {SVG_IN.relative_to(ROOT)}")

    print(f"[START]: Reading glyph from {SVG_IN.relative_to(ROOT)}...")
    raw_d = _path_d(SVG_IN.read_text(encoding="utf-8"))
    start, segments = parse_cubics(raw_d)
    before = max_joint_kink(start, segments)
    start, segments = smooth_path(start, segments, SMOOTH)
    after = max_joint_kink(start, segments)
    path_d = to_path_d(start, segments)
    print(
        f"[PROGRESS]: {len(segments)} cubics; worst joint kink "
        f"{before:.1f}° → {after:.1f}° at smoothing {SMOOTH}."
    )

    x0, y0, x1, y1 = _path_bounds(path_d)
    width, height = x1 - x0, y1 - y0
    if width <= 0 or height <= 0:
        raise SystemExit("[ERROR]: degenerate path bounds")

    safe = CANVAS * (1 - 2 * MARGIN_FRAC)
    scale = safe / width
    stroke = STROKE_PX / scale
    tx = (CANVAS - width * scale) / 2 - x0 * scale
    ty = (CANVAS - height * scale) / 2 - y0 * scale
    transform = f"translate({tx:.6f} {ty:.6f}) scale({scale:.6f})"

    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    source_svg = ICONS_DIR / "icon-source.svg"
    source_svg.write_text(_build_svg(path_d, stroke, transform), encoding="utf-8")

    for filename, size in SIZES:
        out = ICONS_DIR / filename
        result = subprocess.run(
            ["rsvg-convert", "-w", str(size), "-h", str(size), "-o", str(out), str(source_svg)],
            capture_output=True,
            text=True,
        )
        if result.returncode != 0:
            raise SystemExit(f"[ERROR]: rsvg-convert failed for {filename}: {result.stderr}")
        print(f"[PROGRESS]: {out.relative_to(ROOT)} ({size}x{size})")

    manifest = f"""{{
  "name": "EDGES Rinkside",
  "short_name": "Rinkside",
  "description": "Boards-side companion to EDGES Studio — sequence, map, and notes for a program.",
  "start_url": "/rinkside/",
  "scope": "/rinkside/",
  "display": "standalone",
  "background_color": "{APP_COLOR}",
  "theme_color": "{APP_COLOR}",
  "icons": [
    {{ "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" }},
    {{ "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" }}
  ]
}}
"""
    MANIFEST_OUT.write_text(manifest, encoding="utf-8")
    print(f"[SUCCESS]: {len(SIZES)} icons + {MANIFEST_OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
