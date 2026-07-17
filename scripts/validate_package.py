#!/usr/bin/env python3
"""Validate a .edges package."""

import argparse
import sys
from pathlib import Path

from package_lib import validate_package


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate .edges package")
    parser.add_argument("package", help="Path to .edges file")
    args = parser.parse_args()

    data = Path(args.package).read_bytes()
    errors = validate_package(data)
    if errors:
        for err in errors:
            print(f"[ERROR]: {err}")
        return 1
    print("[SUCCESS]: Package valid")
    return 0


if __name__ == "__main__":
    sys.exit(main())
