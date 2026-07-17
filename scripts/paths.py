"""Repo-root path helpers. All scripts resolve data files from here."""

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
SCHEMA = DATA / "schema"
CATALOGUES = DATA / "catalogues"
PROFILES = DATA / "profiles"
FIXTURES = DATA / "fixtures"
BROKEN_FIXTURES = FIXTURES / "broken"
