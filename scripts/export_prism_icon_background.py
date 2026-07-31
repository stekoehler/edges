#!/usr/bin/env python3
"""Export Prism pane-header-style iridescent background for app icon handoff."""

from __future__ import annotations

import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "handoff" / "app-icon" / "background-prism-iridescent.svg"

SURFACE = "#f4f4f6"
CHROME_RGB = "110,92,230"
HUES = [0, 60, 120, 180, 240, 300]
PANE_HEADER_ANGLE = 128

CHROMA_PEAK = 0.26
FRESNEL = 0.64
ICON_BOOST = 2.85
POINTER_T = 0.44
POINTER_INFLUENCE = 0.88


def smooth_bell(t: float) -> float:
    return math.sin(t * math.pi)


def spectral_stops() -> list[tuple[str, float]]:
    peak_base = CHROMA_PEAK * FRESNEL
    peak = peak_base * 0.72 * ICON_BOOST
    hue_shift = (POINTER_T - 0.5) * POINTER_INFLUENCE * 320
    pos_shift = (POINTER_T - 0.5) * POINTER_INFLUENCE * 0.22
    sat = min(92, round(74 * (1 + (ICON_BOOST - 1) * 0.35)))
    lit = 56

    stops: list[tuple[str, float]] = [(f"rgba({CHROME_RGB}, {peak * 0.06:.3f})", 0.0)]
    for i in range(6):
        h = (HUES[i % len(HUES)] + hue_shift) % 360
        t = i / 5
        pos = max(0.02, min(0.98, t + pos_shift))
        alpha = 0.04 + smooth_bell(t) * peak * 0.75
        stops.append((f"hsla({h:.0f}, {sat}%, {lit}%, {alpha:.3f})", pos))
    stops.append((f"rgba({CHROME_RGB}, {peak * 0.08:.3f})", 1.0))
    return stops


def stop_xml(stops: list[tuple[str, float]]) -> str:
    lines = []
    for color, offset in stops:
        lines.append(f'      <stop offset="{offset * 100:.1f}%" stop-color="{color}"/>')
    return "\n".join(lines)


def css_angle_to_svg_line(angle_deg: float) -> tuple[str, str, str, str]:
    rad = math.radians(angle_deg)
    x1 = 0.5 - math.sin(rad) / 2
    y1 = 0.5 + math.cos(rad) / 2
    x2 = 0.5 + math.sin(rad) / 2
    y2 = 0.5 - math.cos(rad) / 2
    return f"{x1:.3f}", f"{y1:.3f}", f"{x2:.3f}", f"{y2:.3f}"


def main() -> None:
    pool = 0.11 * ICON_BOOST
    edge = 0.07 * ICON_BOOST
    spectral = stop_xml(spectral_stops())
    x1, y1, x2, y2 = css_angle_to_svg_line(PANE_HEADER_ANGLE)

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img" aria-label="Prism iridescent background reference">
  <defs>
    <linearGradient id="frost-base" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="rgba(255,255,255,0.61)"/>
      <stop offset="42%" stop-color="rgba(236,240,252,0.47)"/>
      <stop offset="100%" stop-color="rgba(228,234,248,0.32)"/>
    </linearGradient>
    <linearGradient id="spectral-sheen" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">
{spectral}
    </linearGradient>
    <radialGradient id="hot-pool" cx="96%" cy="6%" r="75%">
      <stop offset="0%" stop-color="rgba(255,255,255,{pool:.3f})"/>
      <stop offset="28%" stop-color="rgba(240,244,255,{pool * 0.45:.3f})"/>
      <stop offset="72%" stop-color="rgba(240,244,255,0)"/>
    </radialGradient>
    <radialGradient id="edge-rose" cx="0%" cy="52%" r="68%">
      <stop offset="0%" stop-color="rgba(255,168,208,{edge:.3f})"/>
      <stop offset="100%" stop-color="rgba(255,168,208,0)"/>
    </radialGradient>
    <radialGradient id="edge-blue" cx="100%" cy="48%" r="68%">
      <stop offset="0%" stop-color="rgba(148,208,255,{edge:.3f})"/>
      <stop offset="100%" stop-color="rgba(148,208,255,0)"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="{SURFACE}"/>
  <rect width="1024" height="1024" fill="url(#frost-base)"/>
  <rect width="1024" height="1024" fill="url(#edge-rose)"/>
  <rect width="1024" height="1024" fill="url(#edge-blue)"/>
  <rect width="1024" height="1024" fill="url(#spectral-sheen)" style="mix-blend-mode:screen"/>
  <rect width="1024" height="1024" fill="url(#hot-pool)" style="mix-blend-mode:screen"/>
</svg>
"""
    OUT.write_text(svg, encoding="utf-8")
    print(f"[SUCCESS]: {OUT.relative_to(ROOT)} (boost {ICON_BOOST}x, paneHeader spectral)")


if __name__ == "__main__":
    main()
