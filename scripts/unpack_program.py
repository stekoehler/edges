#!/usr/bin/env python3
"""Unpack a .edges package to a directory."""

import argparse
import json
import sys
from pathlib import Path

from package_lib import unpack_package


def main() -> int:
    parser = argparse.ArgumentParser(description="Unpack .edges zip to a folder")
    parser.add_argument("package", help="Path to .edges file")
    parser.add_argument("-o", "--output", required=True, help="Output directory")
    args = parser.parse_args()

    data = Path(args.package).read_bytes()
    result = unpack_package(data)
    out = Path(args.output)
    out.mkdir(parents=True, exist_ok=True)

    (out / "manifest.json").write_text(json.dumps(result["manifest"], indent=2))
    (out / "program.json").write_text(json.dumps(result["program"], indent=2))
    for name, blob in result["assets"].items():
        dest = out / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(blob)

    print(f"[SUCCESS]: Unpacked to {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
