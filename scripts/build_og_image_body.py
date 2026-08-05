"""Card body for build_og_image.py — kept separate so the long SVG stays readable.

The wordmark is not a filled shape with a gradient on it. It is a *window*: the glyph's own
outline masks a magnified, refracted copy of the ice field behind it, with a faint sheen and a
specular lit edge on top. That is what the landing page does, and it is the difference between
glass and a blue letter — a solid fill reads dense and opaque no matter how good the gradient.
"""

from __future__ import annotations

# The glyph's 1000x280 box, placed in the 1200x630 card.
MARK_W = 720
MARK_SCALE = MARK_W / 1000
MARK_H = 280 * MARK_SCALE


def card_svg(width: int, height: int, sweep_paths: str, outline: str) -> str:
    tx = (width - MARK_W) / 2
    ty = (height - MARK_H) / 2
    place = f"translate({tx:.2f} {ty:.2f}) scale({MARK_SCALE:.4f})"

    return f"""<svg class="card" viewBox="0 0 {width} {height}" aria-label="EDGES">
  <defs>
    <!-- The ice field, once — drawn plainly behind, and again bent through the glyph. -->
    <g id="field">
      <g transform="translate(0 -8) scale(1 1.07)">
{sweep_paths}
      </g>
    </g>

    <linearGradient id="sheen" x1="0.1" y1="0" x2="0.55" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/>
      <stop offset="0.32" stop-color="#00c7be" stop-opacity="0.13"/>
      <stop offset="0.68" stop-color="#0a6fd0" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#0a3a63" stop-opacity="0.26"/>
    </linearGradient>

    <!-- Genuinely bends the field: turbulence displaces the copy seen through the glass. -->
    <filter id="refract" filterUnits="userSpaceOnUse" x="0" y="0" width="{width}" height="{height}">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.011" numOctaves="2" seed="11"
        result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="42"
        xChannelSelector="R" yChannelSelector="G"/>
    </filter>

    <!-- The glyph's own alpha becomes a lit ice edge. -->
    <filter id="bevel" filterUnits="userSpaceOnUse" x="0" y="0" width="{width}" height="{height}">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.9" result="soft"/>
      <feSpecularLighting in="soft" surfaceScale="3.6" specularConstant="0.98"
        specularExponent="17" lighting-color="#ffffff" result="spec">
        <feDistantLight azimuth="228" elevation="60"/>
      </feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in"/>
    </filter>

    <mask id="glyph" maskUnits="userSpaceOnUse" x="0" y="0" width="{width}" height="{height}"
      style="mask-type: alpha">
      <g transform="{place}">{outline}</g>
    </mask>
  </defs>

  <use href="#field"/>

  <!-- The glass itself: field, magnified and bent, seen only through the glyph.
       The shadow sits on the wrapper so it reads the *masked* result — a filter on the masked
       group would shadow the whole field rect instead. -->
  <g style="filter: drop-shadow(0 11px 15px rgba(46,74,99,0.30))">
    <g mask="url(#glyph)">
      <g transform="translate({width / 2} {height / 2}) scale(1.5) translate({-width / 2} {-height / 2})">
        <use href="#field" filter="url(#refract)"/>
      </g>
      <rect width="{width}" height="{height}" fill="url(#sheen)"/>
      <rect width="{width}" height="{height}" fill="#12405f" opacity="0.12"/>
    </g>
  </g>

  <g filter="url(#bevel)" style="mix-blend-mode:screen" opacity="1">
    <g transform="{place}">{outline}</g>
  </g>
</svg>
"""
