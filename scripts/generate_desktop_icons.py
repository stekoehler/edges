#!/usr/bin/env python3
"""Build the macOS desktop icons — app icon and .edges document icon.

Separate from `generate_app_icons.py` on purpose. That one builds the **web/PWA** icons, which
must be full-bleed and maskable: iOS crops them to its own shape, so art that stops short of the
edges gets a visible margin. macOS wants the exact opposite. Its icons are a *squircle inset in a
transparent canvas* — Apple's grid puts an 824x824 body in a 1024 frame with a drop shadow, and an
app that ignores it sits visibly larger and squarer than everything around it in the Dock. That
was the report: "app icon square, not aligned with other macos app icons".

Both read the same art (`app/public/icons/icon-source.svg`), so the letterform stays one source of
truth and only the framing differs.

The corner is a real superellipse, not a rounded rect. macOS has used continuous corners since Big
Sur; a plain `rx` is close enough to fool you in isolation and wrong next to a real icon, which is
the only place it is ever seen.

Outputs (both regenerable, never hand-edit):
  build/desktop-icons/app-1024.png       -> feed to `npx tauri icon`
  build/desktop-icons/doc.icns           -> the .edges document icon
"""

import base64
import math
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "app" / "public" / "icons" / "icon-source.svg"
OUT = ROOT / "build" / "desktop-icons"

CANVAS = 1024
BODY = 824               # Apple's macOS icon grid: 824 body in a 1024 frame
INSET = (CANVAS - BODY) // 2
SQUIRCLE_N = 5.0         # superellipse exponent; ~5 matches the macOS corner
SHADOW = "40x18+0+14"    # soft, low — matches how system icons sit on the Dock


def run(cmd: list[str]) -> None:
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        print(f"[ERROR]: {' '.join(cmd[:3])}… -> {proc.stderr.strip()[:400]}")
        sys.exit(1)


def superellipse_path(size: int, n: float = SQUIRCLE_N, steps: int = 720) -> str:
    """Closed path for a superellipse of `size`, origin at 0,0."""
    a = b = size / 2
    pts = []
    for i in range(steps):
        t = 2 * math.pi * i / steps
        ct, st = math.cos(t), math.sin(t)
        x = a * math.copysign(abs(ct) ** (2 / n), ct) + a
        y = b * math.copysign(abs(st) ** (2 / n), st) + b
        pts.append(f"{x:.2f},{y:.2f}")
    return "M" + "L".join(pts) + "Z"


def render_svg(svg: str, width: int, height: int, dest: Path) -> None:
    tmp = dest.with_suffix(".svg")
    tmp.write_text(svg, encoding="utf-8")
    run(["rsvg-convert", "-w", str(width), "-h", str(height), str(tmp), "-o", str(dest)])
    tmp.unlink()


def build_app_icon() -> Path:
    print("[START]: app icon — squircle body inset in a transparent 1024 frame")
    art = OUT / "_art.png"
    run(["rsvg-convert", "-w", str(BODY), "-h", str(BODY), str(ART), "-o", str(art)])

    mask = OUT / "_mask.png"
    render_svg(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{BODY}" height="{BODY}">'
        f'<path d="{superellipse_path(BODY)}" fill="#fff"/></svg>',
        BODY, BODY, mask,
    )

    body = OUT / "_body.png"
    run(["magick", str(art), str(mask), "-alpha", "off",
         "-compose", "CopyOpacity", "-composite", str(body)])

    dest = OUT / "app-1024.png"
    run(["magick", "-size", f"{CANVAS}x{CANVAS}", "xc:none",
         "(", str(body), "-background", "black", "-shadow", SHADOW, ")",
         "-geometry", f"+{INSET}+{INSET + 6}", "-composite",
         "(", str(body), ")", "-geometry", f"+{INSET}+{INSET}", "-composite",
         str(dest)])
    for f in (art, mask, body):
        f.unlink(missing_ok=True)
    print(f"[SUCCESS]: {dest.relative_to(ROOT)}")
    return dest


def build_document_icon() -> Path:
    """A page with a folded corner carrying the mark — the macOS document convention.

    The glyph sits at 46% of the page width and slightly below centre, because a document icon is
    read at 32px in a list far more often than at 512, and centred art at full size reads as
    bottom-heavy once the fold is there.
    """
    print("[START]: document icon — .edges page")
    glyph_px = 300
    glyph = OUT / "_glyph.png"
    run(["rsvg-convert", "-w", str(glyph_px), "-h", str(glyph_px), str(ART), "-o", str(glyph)])

    # The art is full-bleed on a dark ground, so dropping it straight onto the page reads as a
    # pasted screenshot — a hard dark rectangle. Cutting it to the same superellipse as the app
    # icon makes it a badge instead, and makes the two icons obviously the same family.
    #
    # Using the glyph alone is not an option: the mark is pale ice, which disappears on white
    # paper. The dark ground is what carries the contrast, so it has to stay — it just has to be
    # the right shape.
    badge_mask = OUT / "_badge_mask.png"
    render_svg(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{glyph_px}" height="{glyph_px}">'
        f'<path d="{superellipse_path(glyph_px)}" fill="#fff"/></svg>',
        glyph_px, glyph_px, badge_mask,
    )
    run(["magick", str(glyph), str(badge_mask), "-alpha", "off",
         "-compose", "CopyOpacity", "-composite", str(glyph)])
    badge_mask.unlink(missing_ok=True)
    embedded = base64.b64encode(glyph.read_bytes()).decode()

    pw, ph = 656, 848                      # page, portrait, inside a 1024 frame
    px, py = (CANVAS - pw) // 2, (CANVAS - ph) // 2
    fold = 168                             # folded corner size
    r = 26
    gx = px + (pw - glyph_px) // 2
    gy = py + int(ph * 0.52) - glyph_px // 2

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     width="{CANVAS}" height="{CANVAS}" viewBox="0 0 {CANVAS} {CANVAS}">
  <defs>
    <linearGradient id="page" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef3f9"/>
    </linearGradient>
    <linearGradient id="foldg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#cfdcea"/><stop offset="1" stop-color="#e9f0f7"/>
    </linearGradient>
    <filter id="badgeshadow" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#0d1b2a" flood-opacity="0.30"/>
    </filter>
    <filter id="drop" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#0d1b2a" flood-opacity="0.24"/>
    </filter>
  </defs>
  <g filter="url(#drop)">
    <path d="M{px + r},{py} H{px + pw - fold} L{px + pw},{py + fold} V{py + ph - r}
             a{r},{r} 0 0 1 -{r},{r} H{px + r} a{r},{r} 0 0 1 -{r},-{r} V{py + r}
             a{r},{r} 0 0 1 {r},-{r} Z"
          fill="url(#page)" stroke="#c4d3e3" stroke-width="2"/>
    <path d="M{px + pw - fold},{py} L{px + pw},{py + fold} H{px + pw - fold} Z"
          fill="url(#foldg)" stroke="#c4d3e3" stroke-width="2" stroke-linejoin="round"/>
  </g>
  <g filter="url(#badgeshadow)">
    <image x="{gx}" y="{gy}" width="{glyph_px}" height="{glyph_px}"
           xlink:href="data:image/png;base64,{embedded}"/>
  </g>
</svg>"""

    master = OUT / "doc-1024.png"
    render_svg(svg, CANVAS, CANVAS, master)
    glyph.unlink(missing_ok=True)

    iconset = OUT / "doc.iconset"
    if iconset.exists():
        shutil.rmtree(iconset)
    iconset.mkdir(parents=True)
    for size in (16, 32, 128, 256, 512):
        for scale, suffix in ((1, ""), (2, "@2x")):
            px_ = size * scale
            run(["magick", str(master), "-resize", f"{px_}x{px_}",
                 str(iconset / f"icon_{size}x{size}{suffix}.png")])

    dest = OUT / "doc.icns"
    run(["iconutil", "-c", "icns", str(iconset), "-o", str(dest)])
    shutil.rmtree(iconset)
    print(f"[SUCCESS]: {dest.relative_to(ROOT)}")
    return dest


def main() -> None:
    if not ART.is_file():
        print(f"[ERROR]: missing art source {ART}")
        sys.exit(1)
    for tool in ("rsvg-convert", "magick", "iconutil"):
        if shutil.which(tool) is None:
            print(f"[ERROR]: {tool} not found")
            sys.exit(1)
    OUT.mkdir(parents=True, exist_ok=True)
    build_app_icon()
    build_document_icon()
    print("[SUCCESS]: desktop icons built. Feed app-1024.png to `npx tauri icon`.")


if __name__ == "__main__":
    main()
