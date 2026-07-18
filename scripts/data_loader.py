"""Load versioned data (profiles, catalogues) via manifest — no hardcoded paths in engine code."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from paths import CATALOGUES, DATA, PROFILES

MANIFEST_PATH = DATA / "manifest.json"


@lru_cache(maxsize=1)
def load_manifest() -> dict[str, Any]:
    return json.loads(MANIFEST_PATH.read_text())


def _resolve_data_path(relative: str) -> Path:
    path = DATA / relative
    if not path.is_file():
        raise FileNotFoundError(f"manifest entry not found on disk: {relative}")
    return path


def profile_id_for_document(doc: dict[str, Any]) -> str | None:
    ruleset = doc.get("ruleset") or {}
    return ruleset.get("id")


def sov_table_id_for_document(doc: dict[str, Any]) -> str:
    ruleset = doc.get("ruleset") or {}
    return ruleset.get("sovTableId") or load_manifest()["defaults"]["sovTableId"]


def load_profile(profile_id: str) -> dict[str, Any]:
    manifest = load_manifest()
    rel = manifest.get("profiles", {}).get(profile_id)
    if not rel:
        raise KeyError(
            f"No requirements profile registered for ruleset id {profile_id!r}. "
            f"Add it to data/manifest.json → profiles."
        )
    return json.loads(_resolve_data_path(rel).read_text())


def load_profile_for_document(doc: dict[str, Any]) -> dict[str, Any]:
    profile_id = profile_id_for_document(doc)
    if not profile_id:
        raise ValueError("Program has no ruleset.id — cannot resolve compliance profile.")
    profile = load_profile(profile_id)
    if profile.get("profileId") != profile_id:
        raise ValueError(
            f"Profile file profileId {profile.get('profileId')!r} "
            f"does not match ruleset.id {profile_id!r}"
        )
    return profile


def load_elements_catalogue(sov_table_id: str | None = None) -> dict[str, Any]:
    manifest = load_manifest()
    sid = sov_table_id or manifest["defaults"]["sovTableId"]
    rel = manifest.get("catalogues", {}).get(sid)
    if not rel:
        raise KeyError(
            f"No element catalogue registered for sovTableId {sid!r}. "
            f"Add it to data/manifest.json → catalogues."
        )
    return json.loads(_resolve_data_path(rel).read_text())


def load_elements_catalogue_for_document(doc: dict[str, Any]) -> dict[str, Any]:
    return load_elements_catalogue(sov_table_id_for_document(doc))


def load_turns_catalogue(catalogue_id: str | None = None) -> dict[str, Any]:
    manifest = load_manifest()
    cid = catalogue_id or manifest.get("defaults", {}).get("turnsCatalogueId", "isu.turns.2025-26")
    rel = manifest.get("catalogues", {}).get(cid)
    if not rel:
        raise KeyError(
            f"No turns catalogue registered for id {cid!r}. "
            f"Add it to data/manifest.json → catalogues."
        )
    return json.loads(_resolve_data_path(rel).read_text())


def list_registered_profiles() -> list[str]:
    return sorted(load_manifest().get("profiles", {}).keys())


def validate_manifest() -> list[str]:
    """Return errors if manifest entries are missing or profileIds mismatch."""
    errors: list[str] = []
    manifest = load_manifest()
    for profile_id, rel in manifest.get("profiles", {}).items():
        try:
            path = _resolve_data_path(rel)
        except FileNotFoundError as exc:
            errors.append(str(exc))
            continue
        data = json.loads(path.read_text())
        if data.get("profileId") != profile_id:
            errors.append(
                f"{rel}: profileId {data.get('profileId')!r} != manifest key {profile_id!r}"
            )
    for cat_id, rel in manifest.get("catalogues", {}).items():
        try:
            _resolve_data_path(rel)
        except FileNotFoundError as exc:
            errors.append(str(exc))

    # Every profile.*.json on disk must be registered (no orphan data files).
    registered_paths = {manifest["profiles"][k] for k in manifest.get("profiles", {})}
    for path in sorted(PROFILES.glob("profile.*.json")):
        rel = f"profiles/{path.name}"
        if rel not in registered_paths:
            errors.append(f"orphan profile file not in manifest: {rel}")

    return errors
