#!/usr/bin/env python3
"""Rink-framed wordmark: stylized rink + light cursive Edges."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

INK = "#1C1B1A"
PAPER = "#F7F6F3"
FROST = "#B8B5AE"  # secondary rink marks — recede behind wordmark


@dataclass(frozen=True)
class WordmarkStyle:
    name: str
    font_path: Path
    font_index: int = 0
    text: str = "Edges"
    size: float = 42
    tracking: float = 0.14  # extra em spacing between letters
    fill: bool = True


STYLES: tuple[WordmarkStyle, ...] = (
    WordmarkStyle("snell", Path("/System/Library/Fonts/Supplemental/SnellRoundhand.ttc"), 0, size=50, tracking=0.14),
    WordmarkStyle("signpainter", Path("/System/Library/Fonts/Supplemental/SignPainter.ttc"), 0, size=44, tracking=0.18),
    WordmarkStyle("chancery", Path("/System/Library/Fonts/Supplemental/Apple Chancery.ttf"), 0, size=40, tracking=0.12),
)


def text_to_path(style: WordmarkStyle) -> tuple[str, float, float, float, float]:
    font = TTFont(style.font_path, fontNumber=style.font_index)
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    scale = style.size / font["head"].unitsPerEm
    track = style.tracking * style.size

    parts: list[str] = []
    bounds = BoundsPen(glyph_set)
    x = 0.0
    for i, ch in enumerate(style.text):
        name = cmap.get(ord(ch))
        if not name:
            continue
        svg_pen = SVGPathPen(glyph_set)
        t = Transform().scale(scale, -scale).translate(x, 0)
        pen = TransformPen(svg_pen, t)
        glyph_set[name].draw(pen)
        seg = svg_pen.getCommands()
        if seg:
            parts.append(seg)
        glyph_set[name].draw(TransformPen(bounds, t))
        x += glyph_set[name].width * scale + (track if i < len(style.text) - 1 else 0)

    xmin, ymin, xmax, ymax = bounds.bounds
    return " ".join(parts), xmin, ymin, xmax - xmin, ymax - ymin


def rink_markup(*, square: bool) -> list[str]:
    if square:
        rx, ry, rw, rh, rr = 10, 22, 80, 56, 28
        z1, z2, mid, gl, gr, cr = 36, 64, 50, 18, 82, 9
        y0, y1 = 26, 74
    else:
        rx, ry, rw, rh, rr = 10, 10, 260, 84, 42
        z1, z2, mid, gl, gr, cr = 92, 188, 140, 38, 242, 14
        y0, y1 = 14, 94

    return [
        '  <g fill="none" stroke-linecap="round" stroke-linejoin="round">',
        f'    <rect x="{rx}" y="{ry}" width="{rw}" height="{rh}" rx="{rr}" stroke="{INK}" stroke-width="1.5"/>',
        f'    <line x1="{z1}" y1="{y0}" x2="{z1}" y2="{y1}" stroke="{FROST}" stroke-width="0.75"/>',
        f'    <line x1="{z2}" y1="{y0}" x2="{z2}" y2="{y1}" stroke="{FROST}" stroke-width="0.75"/>',
        f'    <line x1="{mid}" y1="{y0}" x2="{mid}" y2="{y1}" stroke="{INK}" stroke-width="1"/>',
        f'    <line x1="{gl}" y1="{y0}" x2="{gl}" y2="{y1}" stroke="{FROST}" stroke-width="0.75"/>',
        f'    <line x1="{gr}" y1="{y0}" x2="{gr}" y2="{y1}" stroke="{FROST}" stroke-width="0.75"/>',
        f'    <circle cx="{mid}" cy="{(y0+y1)//2}" r="{cr}" stroke="{FROST}" stroke-width="0.75"/>',
        f'    <path d="M {rx+10} {(y0+y1)//2} A 10 10 0 0 1 {rx+10} {(y0+y1)//2-12}" stroke="{FROST}" stroke-width="0.75"/>',
        f'    <path d="M {rx+rw-10} {(y0+y1)//2} A 10 10 0 0 0 {rx+rw-10} {(y0+y1)//2-12}" stroke="{FROST}" stroke-width="0.75"/>',
        "  </g>",
    ]


def compose(
    path_d: str,
    xmin: float,
    ymin: float,
    text_w: float,
    text_h: float,
    *,
    square: bool,
    background: bool,
) -> str:
    vb_w, vb_h = (100.0, 100.0) if square else (280.0, 104.0)
    cx, cy = (50.0, 50.0) if square else (140.0, 52.0)
    pad_x = 28 if square else 34
    pad_y = 16 if square else 20
    scale = min((vb_w - 2 * pad_x) / text_w, (vb_h - 2 * pad_y) / text_h) * 0.92
    tx = cx - (xmin + text_w / 2) * scale
    ty = cy - (ymin + text_h / 2) * scale

    lines = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vb_w:.0f} {vb_h:.0f}" fill="none" role="img" aria-label="Edges">',
    ]
    if background:
        lines.append(f'  <rect width="{vb_w:.0f}" height="{vb_h:.0f}" fill="{PAPER}"/>')
    lines.extend(rink_markup(square=square))
    lines += [
        f'  <g transform="translate({tx:.2f} {ty:.2f}) scale({scale:.4f})">',
        f'    <path d="{path_d}" fill="{INK}" stroke="none"/>',
        "  </g>",
        "</svg>",
    ]
    return "\n".join(lines) + "\n"


def main() -> None:
    out = Path(__file__).resolve().parents[1] / "brand" / "logo"
    primary = STYLES[0]
    for style in STYLES:
        path_d, xmin, ymin, w, h = text_to_path(style)
        (out / f"mark-rink-{style.name}.svg").write_text(
            compose(path_d, xmin, ymin, w, h, square=False, background=True), encoding="utf-8"
        )

    path_d, xmin, ymin, w, h = text_to_path(primary)
    (out / "mark-rink-wordmark.svg").write_text(
        compose(path_d, xmin, ymin, w, h, square=False, background=True), encoding="utf-8"
    )
    (out / "mark-rink-icon.svg").write_text(
        compose(path_d, xmin, ymin, w, h, square=True, background=True), encoding="utf-8"
    )
    (out / "mark.svg").write_text(
        compose(path_d, xmin, ymin, w, h, square=False, background=False), encoding="utf-8"
    )
    print(f"[SUCCESS] Primary={primary.name} bbox={w:.1f}x{h:.1f} -> {out}")


if __name__ == "__main__":
    main()
