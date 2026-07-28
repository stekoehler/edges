#!/usr/bin/env python3
"""G2 gate: enumerate npm production dependency licenses from package-lock.json.

Scans direct + transitive production deps bundled into app/dist via Vite.
Also lists self-hosted static assets requiring attribution.

Usage:
  uv run python scripts/license_inventory.py          # print summary
  uv run python scripts/license_inventory.py --json   # machine-readable
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOCK = ROOT / "app" / "package-lock.json"

# Licenses that block commercial exemption or need conscious acceptance.
FLAG_PATTERNS = [
    (r"GPL|AGPL|LGPL", "copyleft — verify commercial exemption path"),
    (r"NC|Non-Commercial", "non-commercial"),
    (r"UNLICENSED|UNKNOWN", "missing or unknown license"),
]

STATIC_ASSETS = [
    {
        "name": "Nunito Sans",
        "path": "app/public/fonts/*.woff2",
        "license": "SIL Open Font License 1.1",
        "attribution_required": True,
        "notes": "Self-hosted; OFL requires copyright notice in distributed product.",
    },
    {
        "name": "Google Material Symbols (path data)",
        "path": "app/src/lib/studio/materialSymbols.ts",
        "license": "Apache License 2.0",
        "attribution_required": False,
        "notes": "Inlined SVG paths; attribution appreciated, not required per Google.",
    },
]

PYTHON_CI = [
    {
        "name": "jsonschema",
        "license": "MIT",
        "shipped": False,
        "notes": "CI/reference engine only; not in static Netlify deploy.",
    },
]


def load_lock() -> dict:
    if not LOCK.is_file():
        raise SystemExit(f"missing {LOCK}")
    return json.loads(LOCK.read_text())


def pkg_key(path: str) -> str | None:
    if not path.startswith("node_modules/"):
        return None
    rest = path[len("node_modules/") :]
    if rest.startswith("@"):
        parts = rest.split("/")
        if len(parts) >= 2:
            return f"{parts[0]}/{parts[1]}"
        return None
    return rest.split("/")[0]


def collect_production_packages(lock: dict) -> dict[str, dict]:
    packages = lock.get("packages", {})
    root = packages.get("", {})
    direct = set(root.get("dependencies", {}).keys())

    # Build adjacency from lockfile paths.
    by_key: dict[str, dict] = {}
    deps_of: dict[str, set[str]] = {}

    for path, meta in packages.items():
        key = pkg_key(path)
        if not key:
            continue
        by_key[key] = {
            "version": meta.get("version", "?"),
            "license": meta.get("license", "UNKNOWN"),
            "dev": meta.get("dev", False),
        }
        child_deps = meta.get("dependencies", {})
        deps_of[key] = set(child_deps.keys())

    # Walk production tree from direct runtime deps.
    prod: set[str] = set()
    stack = list(direct)
    while stack:
        key = stack.pop()
        if key in prod:
            continue
        meta = by_key.get(key)
        if not meta:
            continue
        if meta.get("dev"):
            continue
        prod.add(key)
        stack.extend(deps_of.get(key, []))

    return {k: by_key[k] for k in sorted(prod)}


def flag_license(license_str: str) -> list[str]:
    flags: list[str] = []
    lic = str(license_str)
    for pattern, reason in FLAG_PATTERNS:
        if re.search(pattern, lic, re.I):
            flags.append(reason)
    return flags


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    lock = load_lock()
    prod = collect_production_packages(lock)

    flagged = []
    rows = []
    for name, meta in prod.items():
        lic = meta["license"]
        flags = flag_license(lic)
        row = {
            "name": name,
            "version": meta["version"],
            "license": lic,
            "flagged": flags,
        }
        rows.append(row)
        if flags:
            flagged.append(row)

    result = {
        "production_npm": rows,
        "flagged": flagged,
        "static_assets": STATIC_ASSETS,
        "python_ci": PYTHON_CI,
    }

    if args.json:
        print(json.dumps(result, indent=2))
        return

    print("[START]: License inventory (production npm bundle)")
    print(f"  Direct runtime deps: {len(prod)} packages in tree")
    print()
    for row in rows:
        flag = " FLAG" if row["flagged"] else ""
        print(f"  {row['name']}@{row['version']} — {row['license']}{flag}")
        for f in row["flagged"]:
            print(f"    ⚠ {f}")
    print()
    print("Static assets:")
    for a in STATIC_ASSETS:
        req = "attribution required" if a["attribution_required"] else "no attribution required"
        print(f"  {a['name']} — {a['license']} ({req})")
    print()
    print("Python CI (not shipped):")
    for p in PYTHON_CI:
        print(f"  {p['name']} — {p['license']}")
    print()
    if flagged:
        print(f"[WARN]: {len(flagged)} flagged item(s) — Stefan review required")
        sys.exit(1)
    print("[SUCCESS]: No flagged production npm licenses")


if __name__ == "__main__":
    main()
