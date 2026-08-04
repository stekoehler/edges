"""Vectorize the EDGES wordmark PNG into a filled outline path for the landing hero.

The hero treats the wordmark as ice: the page background is magnified and bent, then seen only
*through* the glyph. That needs the real letterform as a shape — the handwritten logotype's
thick/thin modulation is the whole character of the mark, and a uniform-width stroke along the
centreline throws it away.

No vector master exists (`icons/icon-source.svg` carries a coarse simplified centreline for the
favicon, not the letterform), so we trace the 1000x280 ink PNG once and commit the result.

Requires ImageMagick and potrace (`brew install imagemagick potrace`) — build-time only, the
shipped page has no dependency on either.

Run:  uv run python scripts/build_wordmark_outline.py
Writes the standalone asset AND refreshes the inline copy in app/index.html between its markers.
Both are generated — never hand-edit them, fix this script instead.
"""

from __future__ import annotations

import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SOURCE = REPO / "app/public/brand/edges-wordmark-ink.png"
OUTPUT = REPO / "app/src/landing/generated/wordmark-outline.svg"
HTML = REPO / "app/index.html"

BEGIN = "<!-- BEGIN generated wordmark outline"
END = "<!-- END generated wordmark outline -->"

# The mark's own coordinate space, shared with brand/wordmark-handoff-paths.svg (the centreline
# used for the stroke reveal) so the two layers register exactly.
TARGET_W = 1000
TARGET_H = 280

TRACE_WIDTH = 2000  # px fed to potrace; 2x the target is ample for smooth curves
THRESHOLD = "55%"
ALPHAMAX = "1.2"
OPTTOLERANCE = "0.6"


def require(tool: str) -> str:
    path = shutil.which(tool)
    if not path:
        sys.exit(f"[ERROR]: `{tool}` not found. Install it with `brew install imagemagick potrace`.")
    return path


def trace() -> tuple[str, str]:
    """Returns (path_d, potrace_group_transform)."""
    magick = require("magick")
    potrace = require("potrace")

    with tempfile.TemporaryDirectory() as tmp:
        pbm = Path(tmp) / "wordmark.pbm"
        svg = Path(tmp) / "wordmark.svg"
        subprocess.run(
            [magick, str(SOURCE), "-resize", f"{TRACE_WIDTH}x",
             "-background", "white", "-alpha", "remove", "-alpha", "off",
             "-colorspace", "Gray", "-threshold", THRESHOLD, str(pbm)],
            check=True,
        )
        subprocess.run(
            [potrace, str(pbm), "-s", "-o", str(svg), "--flat",
             "-a", ALPHAMAX, "-O", OPTTOLERANCE],
            check=True,
        )
        traced = svg.read_text(encoding="utf-8")

    d_match = re.search(r'\sd="([^"]+)"', traced)
    g_match = re.search(r'<g transform="([^"]+)"', traced)
    if not d_match or not g_match:
        sys.exit("[ERROR]: potrace output did not contain the expected path/group.")
    return d_match.group(1), g_match.group(1)


def normalize_transform(potrace_transform: str) -> str:
    """Compose potrace's own flip with the scale onto the 1000x280 wordmark space."""
    scale = TARGET_W / TRACE_WIDTH
    return f"scale({scale}) {potrace_transform}"


def build_group(path_d: str, transform: str) -> str:
    return (
        f'<g id="wm-outline" transform="{transform}">\n'
        f'  <path d="{path_d}"/>\n'
        f"</g>"
    )


def main() -> None:
    print(f"[START]: Tracing {SOURCE.relative_to(REPO)} at {TRACE_WIDTH}px...")
    path_d, potrace_transform = trace()
    transform = normalize_transform(potrace_transform)
    group = build_group(path_d, transform)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {TARGET_W} {TARGET_H}" '
        f'role="img" aria-label="EDGES">\n{group}\n</svg>\n',
        encoding="utf-8",
    )
    print(f"[PROGRESS]: Wrote {OUTPUT.relative_to(REPO)} ({len(path_d):,} path chars).")

    html = HTML.read_text(encoding="utf-8")
    start = html.find(BEGIN)
    end = html.find(END)
    if start == -1 or end == -1:
        sys.exit(f"[ERROR]: {HTML.relative_to(REPO)} is missing the generated-wordmark markers.")
    head = html[:start]
    tail = html[end + len(END):]
    indent = " " * 14
    body = "\n".join(indent + line for line in group.splitlines())
    marker_open = f"{BEGIN} — built by scripts/build_wordmark_outline.py, do not hand-edit -->"
    HTML.write_text(f"{head}{marker_open}\n{body}\n{indent}{END}{tail}", encoding="utf-8")
    print(f"[SUCCESS]: Refreshed the inline copy in {HTML.relative_to(REPO)}.")


if __name__ == "__main__":
    main()
