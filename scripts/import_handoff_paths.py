#!/usr/bin/env python3
"""Import manual handoff branches from samples/paths.svg into wordmarkHandoffPaths.ts."""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SVG_IN = ROOT / "samples" / "paths.svg"
TS_OUT = ROOT / "app" / "src" / "lib" / "brand" / "wordmarkHandoffPaths.ts"
SVG_PUBLIC = ROOT / "app" / "public" / "brand" / "wordmark-handoff-paths.svg"


def main() -> None:
    svg = SVG_IN.read_text(encoding="utf-8")
    viewbox = re.search(r'viewBox="([^"]+)"', svg)
    if not viewbox:
        raise SystemExit("[ERROR]: viewBox not found in paths.svg")
    branches = re.findall(r'data-branch="(\d+)"[^>]*d="([^"]+)"', svg)
    branches = sorted(branches, key=lambda x: int(x[0]))
    if not branches:
        raise SystemExit("[ERROR]: no path branches found")

    lines = [
        "/** Manual handoff stroke branches — imported from samples/paths.svg */",
        f"export const WORDMARK_HANDOFF_VIEWBOX = '{viewbox.group(1)}' as const",
        "export const WORDMARK_HANDOFF_BRANCHES = [",
    ]
    for branch, d in branches:
        escaped = d.replace("\\", "\\\\").replace("`", "\\`")
        lines.append(f"  {{ branch: {branch}, d: `{escaped}` }},")
    lines.append("] as const")
    lines.append("")
    lines.append("export const WORDMARK_HANDOFF_SOURCE = 'samples/paths.svg' as const")
    lines.append("")

    TS_OUT.write_text("\n".join(lines), encoding="utf-8")
    SVG_PUBLIC.write_text(svg, encoding="utf-8")
    print(f"[SUCCESS]: imported {len(branches)} branches → {TS_OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
