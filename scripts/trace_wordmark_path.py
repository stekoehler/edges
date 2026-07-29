#!/usr/bin/env python3
"""
Centerline trace of the EDGES wordmark ink PNG for stroke-reveal handoff.

Not an outline vectorizer — skeletonizes the stroke mask, walks a single
continuous centerline from the left entry through the word, fits cubic Béziers,
and emits QA metrics + review artifacts.

Run: uv run python scripts/trace_wordmark_path.py

Outputs wordmarkTracePath.ts, review SVG/HTML, and samples/wordmark_trace_metadata.json.
Auto trace passes numeric QA but is not visually final — hand-edit WORDMARK_TRACE_D when ready.
"""

from __future__ import annotations

import json
import math
import sys
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import networkx as nx
from PIL import Image
from scipy import ndimage
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parents[1]
INK_PNG = ROOT / "app" / "public" / "brand" / "edges-wordmark-ink.png"
CONFIG_PATH = ROOT / "samples" / "wordmark_trace_config.json"
METADATA_PATH = ROOT / "samples" / "wordmark_trace_metadata.json"
REVIEW_SVG = ROOT / "app" / "public" / "brand" / "wordmark-trace-review.svg"
REVIEW_HTML = ROOT / "app" / "public" / "brand" / "wordmark-trace-review-animation.html"
TS_OUT = ROOT / "app" / "src" / "lib" / "brand" / "wordmarkTracePath.ts"

VIEWBOX_W = 1024
VIEWBOX_H = 381
MEAN_DIST_MAX = 2.0
P95_DIST_MAX = 4.0
MAX_DIST_MAX = 8.0
SPUR_PRUNE = 10
ALPHA_THRESHOLD = 24
SIMPLIFY_EPS = 1.4
BEZIER_SAMPLES = 400


@dataclass
class TraceConfig:
    start_xy: tuple[int, int] | None = None
    junction_pins: list[dict] | None = None


def load_config() -> TraceConfig:
    if not CONFIG_PATH.exists():
        return TraceConfig()
    data = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    start = data.get("start_xy")
    return TraceConfig(
        start_xy=tuple(start) if start else None,
        junction_pins=data.get("junction_pins"),
    )


def load_stroke_mask(path: Path) -> np.ndarray:
    img = Image.open(path).convert("RGBA")
    alpha = np.array(img.split()[-1], dtype=np.uint8)
    mask = alpha >= ALPHA_THRESHOLD
    # Close tiny breaks without bloating thin script strokes.
    mask = ndimage.binary_closing(mask, structure=np.ones((3, 3), dtype=bool), iterations=1)
    return mask


def prune_skeleton_spurs(skel: np.ndarray, min_len: int) -> np.ndarray:
    """Remove short dead-end branches from skeleton."""
    out = skel.copy()
    changed = True
    while changed:
        changed = False
        coords = np.argwhere(out)
        for y, x in coords:
            neighbors = count_neighbors(out, y, x)
            if neighbors == 1:
                # Walk spur
                spur = [(y, x)]
                cy, cx = y, x
                prev = None
                while True:
                    nbrs = [
                        (ny, nx)
                        for ny in range(cy - 1, cy + 2)
                        for nx in range(cx - 1, cx + 2)
                        if (ny, nx) != (cy, cx)
                        and 0 <= ny < out.shape[0]
                        and 0 <= nx < out.shape[1]
                        and out[ny, nx]
                        and (ny, nx) != prev
                    ]
                    if len(nbrs) != 1:
                        break
                    prev = (cy, cx)
                    cy, cx = nbrs[0]
                    spur.append((cy, cx))
                if len(spur) <= min_len:
                    for sy, sx in spur:
                        out[sy, sx] = False
                    changed = True
    return out


def count_neighbors(skel: np.ndarray, y: int, x: int) -> int:
    n = 0
    for ny in range(y - 1, y + 2):
        for nx in range(x - 1, x + 2):
            if (ny, nx) == (y, x):
                continue
            if 0 <= ny < skel.shape[0] and 0 <= nx < skel.shape[1] and skel[ny, nx]:
                n += 1
    return n


def build_graph(skel: np.ndarray) -> dict[tuple[int, int], set[tuple[int, int]]]:
    graph: dict[tuple[int, int], set[tuple[int, int]]] = defaultdict(set)
    ys, xs = np.where(skel)
    for y, x in zip(ys.tolist(), xs.tolist(), strict=True):
        for ny in range(y - 1, y + 2):
            for nx in range(x - 1, x + 2):
                if (ny, nx) == (y, x):
                    continue
                if 0 <= ny < skel.shape[0] and 0 <= nx < skel.shape[1] and skel[ny, nx]:
                    graph[(y, x)].add((ny, nx))
                    graph[(ny, nx)].add((y, x))
    return graph


def find_end(graph: dict, mask: np.ndarray, cfg: TraceConfig) -> tuple[int, int]:
    mid_y = mask.shape[0] // 2
    band = mask.shape[0] // 3
    endpoints = [node for node in graph if count_neighbors_from_graph(graph, node) == 1]
    candidates = [n for n in endpoints if abs(n[0] - mid_y) <= band] or endpoints or list(graph.keys())
    return max(candidates, key=lambda n: (n[1], -abs(n[0] - mid_y)))


def extract_open_stroke(
    path: list[tuple[int, int]],
    start: tuple[int, int],
    end: tuple[int, int],
) -> list[tuple[int, int]]:
    """Take the forward open segment between stroke endpoints inside an Euler circuit."""
    if not path:
        return path
    try:
        start_idx = path.index(start)
    except ValueError:
        start_idx = 0
    # Prefer the later visit to the right tail so the leading line is not skipped.
    end_idx = max(i for i, p in enumerate(path) if p == end)
    if end_idx <= start_idx:
        segment = path[start_idx:] + path[: end_idx + 1]
    else:
        segment = path[start_idx : end_idx + 1]
    # Drop tiny return tail if the circuit closed back to start.
    if len(segment) > 2 and segment[0] == segment[-1]:
        segment = segment[:-1]
    return segment


def find_start(graph: dict, mask: np.ndarray, cfg: TraceConfig) -> tuple[int, int]:
    if cfg.start_xy:
        return cfg.start_xy
    mid_y = mask.shape[0] // 2
    band = mask.shape[0] // 3
    endpoints = [node for node in graph if count_neighbors_from_graph(graph, node) == 1]
    candidates = [n for n in endpoints if abs(n[0] - mid_y) <= band] or endpoints or list(graph.keys())
    return min(candidates, key=lambda n: (n[1], abs(n[0] - mid_y)))


def count_neighbors_from_graph(graph: dict, node: tuple[int, int]) -> int:
    return len(graph.get(node, ()))


def walk_skeleton(
    graph: dict[tuple[int, int], set[tuple[int, int]]],
    start: tuple[int, int],
) -> list[tuple[int, int]]:
    """Cover all skeleton edges (Chinese postman / Eulerized trail)."""
    if start not in graph:
        raise ValueError(f"Start node {start} not in skeleton graph")

    g = nx.Graph()
    for u, nbrs in graph.items():
        for v in nbrs:
            if u < v:
                g.add_edge(u, v)

    if g.number_of_edges() == 0:
        return [start]

    # Double minimum edges so an Eulerian trail exists, then walk every edge once.
    euler_graph = nx.eulerize(g)
    if start not in euler_graph:
        start = next(iter(euler_graph.nodes))

    trail_edges = list(nx.eulerian_path(euler_graph, source=start))
    if not trail_edges:
        return [start]
    path: list[tuple[int, int]] = [trail_edges[0][0]]
    for _u, v in trail_edges:
        path.append(v)
    return path


def to_svg_coords(poly: list[tuple[int, int]]) -> list[tuple[float, float]]:
    return [(float(x), float(y)) for y, x in poly]


def rdp(points: list[tuple[float, float]], epsilon: float) -> list[tuple[float, float]]:
    if len(points) < 3:
        return points

    def perp_dist(p: tuple[float, float], a: tuple[float, float], b: tuple[float, float]) -> float:
        ax, ay = a
        bx, by = b
        px, py = p
        dx, dy = bx - ax, by - ay
        if dx == 0 and dy == 0:
            return math.hypot(px - ax, py - ay)
        t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
        proj_x = ax + t * dx
        proj_y = ay + t * dy
        return math.hypot(px - proj_x, py - proj_y)

    def rdp_rec(pts: list[tuple[float, float]]) -> list[tuple[float, float]]:
        if len(pts) < 3:
            return pts
        a, b = pts[0], pts[-1]
        max_d = 0.0
        idx = 0
        for i in range(1, len(pts) - 1):
            d = perp_dist(pts[i], a, b)
            if d > max_d:
                max_d = d
                idx = i
        if max_d <= epsilon:
            return [a, b]
        left = rdp_rec(pts[: idx + 1])
        right = rdp_rec(pts[idx:])
        return left[:-1] + right

    return rdp_rec(points)


def catmull_rom_to_bezier(points: list[tuple[float, float]]) -> str:
    """Convert polyline to cubic Bézier chain passing through all points."""
    if len(points) < 2:
        raise ValueError("Need at least 2 points")
    if len(points) == 2:
        return f"M {points[0][0]:.2f} {points[0][1]:.2f} L {points[1][0]:.2f} {points[1][1]:.2f}"

    def pt(i: int) -> tuple[float, float]:
        return points[max(0, min(len(points) - 1, i))]

    parts = [f"M {points[0][0]:.2f} {points[0][1]:.2f}"]
    for i in range(len(points) - 1):
        p0, p1, p2, p3 = pt(i - 1), pt(i), pt(i + 1), pt(i + 2)
        c1 = (p1[0] + (p2[0] - p0[0]) / 6.0, p1[1] + (p2[1] - p0[1]) / 6.0)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6.0, p2[1] - (p3[1] - p1[1]) / 6.0)
        parts.append(
            f"C {c1[0]:.2f} {c1[1]:.2f}, {c2[0]:.2f} {c2[1]:.2f}, {p2[0]:.2f} {p2[1]:.2f}"
        )
    return " ".join(parts)


def fit_cubic_bezier_path(points: list[tuple[float, float]]) -> str:
    if len(points) < 2:
        raise ValueError("Need at least 2 points for path")
    return catmull_rom_to_bezier(points)


def sample_path_d(d: str, n: int = BEZIER_SAMPLES) -> list[tuple[float, float]]:
    """Approximate path length by parsing M/C/L commands."""
    tokens = d.replace(",", " ").split()
    i = 0
    points: list[tuple[float, float]] = []
    current = (0.0, 0.0)

    def read_float() -> float:
        nonlocal i
        v = float(tokens[i])
        i += 1
        return v

    while i < len(tokens):
        cmd = tokens[i]
        i += 1
        if cmd == "M":
            x, y = read_float(), read_float()
            current = (x, y)
            points.append(current)
        elif cmd == "L":
            x, y = read_float(), read_float()
            current = (x, y)
            points.append(current)
        elif cmd == "C":
            x1, y1 = read_float(), read_float()
            x2, y2 = read_float(), read_float()
            x, y = read_float(), read_float()
            # Sample cubic segment
            p0 = current
            p1 = (x1, y1)
            p2 = (x2, y2)
            p3 = (x, y)
            for t in np.linspace(0, 1, max(4, n // 20)):
                mt = 1 - t
                px = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
                py = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
                points.append((px, py))
            current = (x, y)
        else:
            raise ValueError(f"Unsupported path command: {cmd}")
    return points


def path_length(points: list[tuple[float, float]]) -> float:
    total = 0.0
    for a, b in zip(points, points[1:], strict=False):
        total += math.hypot(b[0] - a[0], b[1] - a[1])
    return total


def distance_to_mask(points: list[tuple[float, float]], mask: np.ndarray) -> dict[str, float]:
    """Distance from path samples to nearest stroke pixel (mask True)."""
    dist = ndimage.distance_transform_edt(~mask)
    h, w = mask.shape
    samples = []
    for x, y in points:
        ix = int(round(x))
        iy = int(round(y))
        if 0 <= ix < w and 0 <= iy < h:
            samples.append(float(dist[iy, ix]))
    if not samples:
        return {"mean": 999.0, "max": 999.0, "p95": 999.0}
    arr = np.array(samples)
    return {
        "mean": float(np.mean(arr)),
        "max": float(np.max(arr)),
        "p95": float(np.percentile(arr, 95)),
    }


def coverage_ratio(polyline: list[tuple[int, int]], skel: np.ndarray) -> float:
    skeleton_pixels = int(np.sum(skel))
    if skeleton_pixels == 0:
        return 0.0
    visited = set(polyline)
    hit = sum(1 for y, x in visited if skel[y, x])
    return hit / skeleton_pixels


def write_review_svg(
    d: str,
    start: tuple[float, float],
    end: tuple[float, float],
    png_path: Path,
) -> None:
    png_uri = "/brand/edges-wordmark-ink.png"
    REVIEW_SVG.parent.mkdir(parents=True, exist_ok=True)
    REVIEW_SVG.write_text(
        f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VIEWBOX_W} {VIEWBOX_H}" width="1024" height="381">
  <image href="{png_uri}" x="0" y="0" width="{VIEWBOX_W}" height="{VIEWBOX_H}" opacity="0.15"/>
  <path d="{d}" fill="none" stroke="#e65300" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="{start[0]:.1f}" cy="{start[1]:.1f}" r="5" fill="#06c167"/>
  <circle cx="{end[0]:.1f}" cy="{end[1]:.1f}" r="5" fill="#f83446"/>
</svg>
""",
        encoding="utf-8",
    )


def write_review_html(d: str) -> None:
    REVIEW_HTML.write_text(
        f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>EDGES wordmark trace preview</title>
  <style>
    body {{ margin: 0; background: #e8eef2; display: grid; place-items: center; min-height: 100vh; font-family: system-ui, sans-serif; }}
    .panel {{ background: #fff; padding: 24px; border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,.08); width: min(92vw, 920px); }}
    input[type=range] {{ width: 100%; }}
    svg {{ width: 100%; height: auto; display: block; }}
    .ghost {{ opacity: .12; }}
    .blade {{ fill: none; stroke: #1c1c1e; stroke-width: 2.5; stroke-linecap: round; }}
  </style>
</head>
<body>
  <div class="panel">
    <label>Reveal <input id="t" type="range" min="0" max="1000" value="0"/></label>
    <svg viewBox="0 0 {VIEWBOX_W} {VIEWBOX_H}">
      <image class="ghost" href="/brand/edges-wordmark-ink.png" width="{VIEWBOX_W}" height="{VIEWBOX_H}"/>
      <path id="p" class="blade" d="{d}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
    </svg>
  </div>
  <script>
    const p = document.getElementById('p');
    const t = document.getElementById('t');
    const tick = () => {{
      const u = t.value / 1000;
      p.style.strokeDashoffset = String(1 - u);
      requestAnimationFrame(tick);
    }};
    t.addEventListener('input', () => {{}});
    tick();
  </script>
</body>
</html>
""",
        encoding="utf-8",
    )


def write_ts(d: str, length: float, metrics: dict) -> None:
    TS_OUT.parent.mkdir(parents=True, exist_ok=True)
    escaped = d.replace("\\", "\\\\").replace("`", "\\`")
    TS_OUT.write_text(
        f"""/** Frozen wordmark centerline for library↔Studio handoff — generated by scripts/trace_wordmark_path.py */
export const WORDMARK_TRACE_VIEWBOX = '0 0 {VIEWBOX_W} {VIEWBOX_H}' as const
export const WORDMARK_TRACE_D =
  `{escaped}`
export const WORDMARK_TRACE_PATH_LENGTH = {length:.4f}
export const WORDMARK_TRACE_QA = {{
  meanDistancePx: {metrics['mean']:.4f},
  p95DistancePx: {metrics['p95']:.4f},
  maxDistancePx: {metrics['max']:.4f},
  skeletonCoverage: {metrics['coverage']:.4f},
}} as const
""",
        encoding="utf-8",
    )


def main() -> int:
    print("[START]: Tracing wordmark centerline…")
    cfg = load_config()
    mask = load_stroke_mask(INK_PNG)
    h, w = mask.shape
    global VIEWBOX_W, VIEWBOX_H
    VIEWBOX_W, VIEWBOX_H = w, h
    skel = skeletonize(mask)
    skel = prune_skeleton_spurs(skel, SPUR_PRUNE)
    graph = build_graph(skel)
    start = find_start(graph, mask, cfg)
    end = find_end(graph, mask, cfg)
    circuit = walk_skeleton(graph, start)
    poly = extract_open_stroke(circuit, start, end)
    coverage = coverage_ratio(poly, skel)
    svg_pts = to_svg_coords(poly)
    simplified = rdp(svg_pts, SIMPLIFY_EPS)
    d = fit_cubic_bezier_path(simplified)
    sampled = sample_path_d(d)
    metrics = distance_to_mask(sampled, mask)
    metrics["coverage"] = coverage
    length = path_length(sampled)
    start_xy = sampled[0]
    end_xy = sampled[-1]

    metadata = {
        "pointCount": len(poly),
        "simplifiedCount": len(simplified),
        "pathLength": length,
        "start": list(start_xy),
        "end": list(end_xy),
        "metrics": metrics,
        "pass": (
            metrics["mean"] <= MEAN_DIST_MAX
            and metrics["p95"] <= P95_DIST_MAX
            and metrics["max"] <= MAX_DIST_MAX
            and coverage >= 0.85
            and start_xy[0] < VIEWBOX_W * 0.12
            and end_xy[0] > VIEWBOX_W * 0.88
            and math.hypot(end_xy[0] - start_xy[0], end_xy[1] - start_xy[1]) > VIEWBOX_W * 0.5
        ),
    }
    METADATA_PATH.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    write_review_svg(d, start_xy, end_xy, INK_PNG)
    write_review_html(d)
    write_ts(d, length, metrics)

    print(f"[PROGRESS]: mean dist {metrics['mean']:.2f}px, p95 {metrics['p95']:.2f}px, coverage {coverage:.1%}")
    print(f"[PROGRESS]: path length {length:.1f}, points {len(poly)} → {len(simplified)} simplified")
    if metadata["pass"]:
        print(f"[SUCCESS]: QA passed. Review: {REVIEW_SVG.relative_to(ROOT)}")
        return 0
    print(f"[ERROR]: QA failed — inspect {REVIEW_SVG.relative_to(ROOT)} and tune config", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
