#!/usr/bin/env python3
"""Build the social share card (1200x630) — the landing page's own opening frame.

The card that ships is the first thing anyone sees when the link is shared, so it is composed
from the same generated assets the page itself uses rather than drawn separately: the glass
wordmark (`wordmark-outline.svg`) over the decorative ice sweeps the reel opens on (the `data-d0`
shapes in `program-trace.svg`). Change the glyph or the field and this follows.

**Rendered through Chrome, not rsvg-convert.** Two reasons, both fatal to the alternative:
Nunito Sans is a woff2 in `app/public/fonts/` and not a system font, so librsvg would silently
substitute a fallback typeface; and the glass treatment uses `feSpecularLighting`, which librsvg
renders inconsistently. Chrome loads the real font over file:// and supports the full filter stack.

Run:  uv run python scripts/build_og_image.py
Output is generated — never hand-edit the PNG, fix this script instead.
"""

from __future__ import annotations

import re
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

from build_og_image_body import card_svg

ROOT = Path(__file__).resolve().parents[1]
OUTLINE_SVG = ROOT / "app/src/landing/generated/wordmark-outline.svg"
TRACE_SVG = ROOT / "app/src/landing/generated/program-trace.svg"
FONT = ROOT / "app/public/fonts/nunito-sans-latin.woff2"
OUT_PNG = ROOT / "app/public/og-image.png"

WIDTH, HEIGHT = 1200, 630
RENDER_TIMEOUT_S = 60

# No copy on the card, deliberately. Slack, iMessage, LinkedIn and X all render `og:title` and
# `og:description` as text beside the image, so a tagline in the artwork is said twice — and the
# one that was here was the og:description verbatim.

CHROME_CANDIDATES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    shutil.which("google-chrome") or "",
    shutil.which("chromium") or "",
]


def find_chrome() -> str:
    for candidate in CHROME_CANDIDATES:
        if candidate and Path(candidate).is_file():
            return candidate
    raise SystemExit("[ERROR]: no Chrome/Chromium found — needed to rasterise the card")


def outline_group() -> str:
    """The `<g id="wm-outline">…</g>` block, lifted whole from the generated wordmark."""
    svg = OUTLINE_SVG.read_text(encoding="utf-8")
    match = re.search(r'(<g id="wm-outline".*?</g>)', svg, re.S)
    if not match:
        raise SystemExit(f"[ERROR]: no wm-outline group in {OUTLINE_SVG.relative_to(ROOT)}")
    return match.group(1)


def sweeps() -> list[str]:
    """The decorative sweeps the reel opens on, in the sheet's own 1200x600 coordinates."""
    found = re.findall(r'data-d0="([^"]+)"', TRACE_SVG.read_text(encoding="utf-8"))
    if not found:
        raise SystemExit(f"[ERROR]: no data-d0 sweeps in {TRACE_SVG.relative_to(ROOT)}")
    return found


def build_html() -> str:
    paths = "\n".join(
        f'      <path d="{d}" stroke="#b4cde9" stroke-width="{1.6 + (i % 3) * 0.35:.2f}"'
        f' opacity="{0.26 + (i % 4) * 0.05:.2f}" fill="none" stroke-linecap="round"/>'
        for i, d in enumerate(sweeps())
    )

    return f"""<!doctype html>
<meta charset="utf-8">
<style>
  * {{ margin: 0; padding: 0; }}
  body {{ width: {WIDTH}px; height: {HEIGHT}px; overflow: hidden; background: #e4eef9; }}
  /* The landing page's own ice ground — washes centred, as they are on the page. */
  .ground {{ position: absolute; inset: 0;
    background-image:
      radial-gradient(120% 80% at 50% 0%, rgba(242,242,247,0.92) 0%, rgba(0,0,0,0) 58%),
      radial-gradient(90% 62% at 50% 96%, rgba(0,199,190,0.09) 0%, rgba(0,0,0,0) 62%),
      radial-gradient(circle at 1px 1px, rgba(0,122,255,0.11) 1px, rgba(0,0,0,0) 0);
    background-size: 100% 100%, 100% 100%, 28px 28px; }}
  .card {{ position: absolute; inset: 0; width: {WIDTH}px; height: {HEIGHT}px; }}
</style>
<div class="ground"></div>
{card_svg(WIDTH, HEIGHT, paths, outline_group())}
"""


def main() -> None:
    for asset in (OUTLINE_SVG, TRACE_SVG):
        if not asset.is_file():
            raise SystemExit(f"[ERROR]: missing {asset.relative_to(ROOT)}")

    print("[START]: Composing share card from the generated wordmark and field...")
    chrome = find_chrome()

    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / "og.html"
        page.write_text(build_html(), encoding="utf-8")
        shot = Path(tmp) / "og.png"

        # Wait for the artifact, not for the process. Headless Chrome writes the screenshot
        # promptly and then does not reliably exit — waiting on it (or on its pipes, which its
        # child processes keep open) hangs indefinitely while the PNG has long since been written.
        proc = subprocess.Popen(
            [
                chrome,
                # Old headless, deliberately: `--headless=new` never returns in screenshot mode here.
                "--headless",
                "--disable-gpu",
                "--hide-scrollbars",
                "--no-first-run",
                "--no-default-browser-check",
                f"--screenshot={shot}",
                f"--window-size={WIDTH},{HEIGHT}",
                f"--user-data-dir={tmp}/profile",
                f"file://{page}",
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        try:
            deadline = time.monotonic() + RENDER_TIMEOUT_S
            size = -1
            while time.monotonic() < deadline:
                time.sleep(0.4)
                if not shot.is_file():
                    continue
                # One more tick after the size settles, so a partial write is never copied.
                current = shot.stat().st_size
                if current > 0 and current == size:
                    break
                size = current
            else:
                raise SystemExit(f"[ERROR]: Chrome wrote no screenshot within {RENDER_TIMEOUT_S}s")
        finally:
            proc.terminate()
            try:
                proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                proc.kill()

        shutil.copyfile(shot, OUT_PNG)

    size_kb = OUT_PNG.stat().st_size / 1024
    print(f"[SUCCESS]: {OUT_PNG.relative_to(ROOT)} ({WIDTH}x{HEIGHT}, {size_kb:.0f} kB)")


if __name__ == "__main__":
    main()
