#!/usr/bin/env python3
"""Modularity-only check (fast; no test suite). Used by CI and pre-commit."""

import sys

from ci_gate import scan_engine_modularity, scan_script_opens


def main() -> int:
    from data_loader import validate_manifest

    errors = validate_manifest() + scan_engine_modularity() + scan_script_opens()
    if errors:
        for err in errors:
            print(f"[ERROR]: {err}")
        return 1
    print("[SUCCESS]: modularity check passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
