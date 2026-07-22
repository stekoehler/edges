"""Anonymous local author marker for manifest provenance (WP-02)."""

from __future__ import annotations

import os
import uuid
from pathlib import Path

_INSTALL_DIR = Path.home() / ".edges"
_INSTALL_FILE = _INSTALL_DIR / "install.id"


def get_install_id() -> str:
    env = os.environ.get("EDGES_INSTALL_ID", "").strip()
    if env:
        return env
    if _INSTALL_FILE.is_file():
        return _INSTALL_FILE.read_text(encoding="utf-8").strip()
    _INSTALL_DIR.mkdir(parents=True, exist_ok=True)
    install_id = str(uuid.uuid4())
    _INSTALL_FILE.write_text(install_id, encoding="utf-8")
    return install_id


def local_author_marker() -> str:
    return f"local:{get_install_id()}"
