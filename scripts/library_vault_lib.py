"""Library vault QA fixtures — load catalog, merge patches, apply compliance variants."""

from __future__ import annotations

import copy
import io
import json
import subprocess
import zipfile
from pathlib import Path
from typing import Any

from paths import FIXTURES, ROOT
from package_lib import build_library_stamp, pack_program

VAULT_DIR = FIXTURES / "library-vault"
CATALOG_PATH = VAULT_DIR / "catalog.json"
OUTPUT_DIR = ROOT / "data" / "outputs" / "library-vault"


def _deep_merge(base: dict[str, Any], patch: dict[str, Any]) -> dict[str, Any]:
    out = copy.deepcopy(base)
    for key, value in patch.items():
        if isinstance(value, dict) and isinstance(out.get(key), dict):
            out[key] = _deep_merge(out[key], value)
        else:
            out[key] = copy.deepcopy(value)
    return out


def load_catalog() -> dict[str, Any]:
    return json.loads(CATALOG_PATH.read_text(encoding="utf-8"))


def load_base_program(catalog: dict[str, Any]) -> dict[str, Any]:
    base_path = (VAULT_DIR / catalog["baseFixture"]).resolve()
    return json.loads(base_path.read_text(encoding="utf-8"))


def load_patch(entry: dict[str, Any]) -> dict[str, Any]:
    patch_path = VAULT_DIR / entry["patch"]
    return json.loads(patch_path.read_text(encoding="utf-8"))


def load_athlete_patch(entry: dict[str, Any]) -> dict[str, Any] | None:
    athlete_patch = entry.get("athletePatch")
    if not athlete_patch:
        catalog = load_catalog()
        default = catalog.get("athleteFixture")
        if entry.get("embedAthlete") and default:
            return json.loads((VAULT_DIR / default).resolve().read_text(encoding="utf-8"))
        return None
    return json.loads((VAULT_DIR / athlete_patch).read_text(encoding="utf-8"))


def _strip_element_placement(program: dict[str, Any]) -> None:
    for event in program.get("events", []):
        if event.get("kind") != "element":
            continue
        event.pop("entry", None)
        event.pop("exit", None)


def _apply_compliance_mode(program: dict[str, Any], mode: str | None) -> None:
    if mode == "deferred":
        _strip_element_placement(program)
        return
    if mode == "fail":
        events = program.get("events", [])
        elements = [e for e in events if e.get("kind") == "element" and e.get("element")]
        if elements:
            dup = copy.deepcopy(elements[0])
            dup["id"] = f"{dup['id']}_dup"
            dup["time"] = dict(dup.get("time") or {})
            dup["time"]["startSec"] = float(dup["time"].get("startSec", 0)) + 30
            events.append(dup)
        return
    if mode == "warn":
        for event in program.get("events", []):
            if event.get("kind") != "element":
                continue
            element = event.get("element") or {}
            if element.get("type") == "jump" and element.get("code") == "3Lz":
                element["code"] = "3Lo"
                break


def build_program(entry: dict[str, Any], catalog: dict[str, Any] | None = None) -> dict[str, Any]:
    catalog = catalog or load_catalog()
    base = load_base_program(catalog)
    patch = load_patch(entry)
    program = _deep_merge(base, patch)
    _apply_compliance_mode(program, entry.get("complianceMode"))
    return program


def pack_entry(
    entry: dict[str, Any],
    catalog: dict[str, Any] | None = None,
    *,
    embed_audio: bool = False,
) -> bytes:
    catalog = catalog or load_catalog()
    program = build_program(entry, catalog)
    athlete = load_athlete_patch(entry) if entry.get("embedAthlete") else None
    blob = pack_program(
        program,
        embed_audio=embed_audio,
        embed_athlete=bool(entry.get("embedAthlete")),
        athlete_profile=athlete,
    )
    if entry.get("legacyManifest"):
        blob = _strip_library_stamp(blob)
    elif entry.get("complianceMode") == "warn":
        blob = _patch_library_stamp(
            blob,
            complianceStatus="warn",
            complianceWarnCount=1,
            topFindings=["Vault fixture: review recommended before competition"],
        )
    return blob


def _patch_library_stamp(blob: bytes, **fields: Any) -> bytes:
    with zipfile.ZipFile(io.BytesIO(blob), "r") as zin:
        names = zin.namelist()
        manifest = json.loads(zin.read("manifest.json"))
        library = dict(manifest.get("library") or {})
        library.update(fields)
        manifest["library"] = library
        out = io.BytesIO()
        with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as zout:
            for name in names:
                if name == "manifest.json":
                    zout.writestr(name, json.dumps(manifest, indent=2))
                else:
                    zout.writestr(name, zin.read(name))
        return out.getvalue()


def _strip_library_stamp(blob: bytes) -> bytes:
    with zipfile.ZipFile(io.BytesIO(blob), "r") as zin:
        names = zin.namelist()
        manifest = json.loads(zin.read("manifest.json"))
        manifest.pop("library", None)
        out = io.BytesIO()
        with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as zout:
            for name in names:
                if name == "manifest.json":
                    zout.writestr(name, json.dumps(manifest, indent=2))
                else:
                    zout.writestr(name, zin.read(name))
        return out.getvalue()


def git_sha() -> str:
    try:
        return (
            subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True)
            .strip()
        )
    except (subprocess.CalledProcessError, FileNotFoundError):
        return "unknown"


def stamp_preview(entry: dict[str, Any], catalog: dict[str, Any] | None = None) -> dict[str, Any]:
    program = build_program(entry, catalog)
    athlete = load_athlete_patch(entry) if entry.get("embedAthlete") else None
    return build_library_stamp(program, athlete)
