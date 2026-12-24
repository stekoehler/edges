"""Three-axis athlete level resolution — PCS + glide presets from data catalogues."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any, Literal, TypedDict

from data_loader import load_manifest
from paths import DATA

PcsSource = Literal["age-preset", "manual", "mixed", "unset"]

# Used where no published factor is on file (domestic levels, unknown category).
SEGMENT_FACTOR = {"short": 1.0, "free": 1.67, "show": 1.0}

FEDERATION_TO_JURISDICTION: dict[str, str] = {
    "DEU": "deu",
    "USA": "usfs",
    "CAN": "skate-canada",
    "ISU": "isu",
    "AUT": "aut",
    "SUI": "sui",
    "GBR": "gbr",
    "FRA": "fra",
}

LEGACY_AGE_GROUP_MAP: dict[str, dict[str, str]] = {
    "grassroots": {"jurisdiction": "usfs", "levelId": "grassroots"},
    "juvenile": {"jurisdiction": "usfs", "levelId": "juvenile"},
    "pre-novice": {"jurisdiction": "usfs", "levelId": "pre-novice"},
    "novice": {"jurisdiction": "usfs", "levelId": "novice"},
    "intermediate": {"jurisdiction": "usfs", "levelId": "intermediate"},
    "junior": {"jurisdiction": "isu", "levelId": "junior"},
    "senior": {"jurisdiction": "isu", "levelId": "senior"},
}

DEFAULT_GLIDE_SPEED_MPS = 5.0


class ResolvedLevel(TypedDict, total=False):
    jurisdiction: str | None
    levelId: str | None
    levelLabel: str | None
    pcs: dict[str, float]
    glideSpeedMps: float | None
    legacyAgeGroup: str | None


@lru_cache(maxsize=8)
def _load_catalogue(jurisdiction: str) -> dict[str, Any]:
    manifest = load_manifest()
    cat_id = f"chorecode.age-groups.{jurisdiction}"
    rel = manifest.get("catalogues", {}).get(cat_id)
    if not rel:
        raise KeyError(f"No age-groups catalogue for jurisdiction {jurisdiction!r}")
    return json.loads((DATA / rel).read_text())


@lru_cache(maxsize=1)
def _catalogues_by_jurisdiction() -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    manifest = load_manifest()
    for cat_id, rel in manifest.get("catalogues", {}).items():
        if not cat_id.startswith("chorecode.age-groups."):
            continue
        data = json.loads((DATA / rel).read_text())
        out[data["jurisdiction"]] = data
    return out


def normalize_jurisdiction(raw: str | None, federation: str | None = None) -> str | None:
    if raw:
        lower = raw.lower()
        if lower in {"deu", "usfs", "skate-canada", "isu", "aut", "sui", "gbr", "fra"}:
            return lower
    if federation and federation in FEDERATION_TO_JURISDICTION:
        return FEDERATION_TO_JURISDICTION[federation]
    return None


def _discipline_track(athlete: dict[str, Any] | None) -> str:
    d = (athlete or {}).get("discipline")
    if d in ("pairs", "ice_dance"):
        return d
    return "singles"


def _find_level(
    catalogue: dict[str, Any] | None, level_id: str, discipline: str
) -> dict[str, Any] | None:
    if not catalogue:
        return None
    levels = catalogue.get("levels", [])
    for entry in levels:
        if entry.get("id") == level_id and entry.get("discipline") == discipline:
            return entry
    for entry in levels:
        if entry.get("id") == level_id:
            return entry
    return None


def _preset_from_entry(entry: dict[str, Any] | None) -> ResolvedLevel | None:
    if not entry or not entry.get("pcs"):
        return None
    pcs = entry["pcs"]
    return {
        "levelId": entry["id"],
        "levelLabel": entry.get("label"),
        "pcs": {
            "composition": float(pcs["composition"]),
            "presentation": float(pcs["presentation"]),
            "skatingSkills": float(pcs["skatingSkills"]),
        },
        "glideSpeedMps": entry.get("glideSpeedMps"),
    }


def resolve_athlete_level(athlete: dict[str, Any] | None) -> ResolvedLevel | None:
    if not athlete:
        return None

    discipline = _discipline_track(athlete)
    catalogues = _catalogues_by_jurisdiction()
    jurisdiction = normalize_jurisdiction(
        athlete.get("jurisdiction"), athlete.get("federation")
    )

    isu_category = athlete.get("isuCategory")
    if isu_category:
        entry = _find_level(catalogues.get("isu"), str(isu_category), discipline)
        preset = _preset_from_entry(entry)
        if preset:
            preset["jurisdiction"] = "isu"
            return preset

    domestic = athlete.get("domesticLevel")
    if domestic and jurisdiction:
        domestic_cat = catalogues.get(jurisdiction)
        entry = _find_level(domestic_cat, str(domestic), discipline)
        if entry and entry.get("pcs"):
            return {
                "jurisdiction": jurisdiction,
                "levelId": entry["id"],
                "levelLabel": entry.get("label"),
                "pcs": {
                    "composition": float(entry["pcs"]["composition"]),
                    "presentation": float(entry["pcs"]["presentation"]),
                    "skatingSkills": float(entry["pcs"]["skatingSkills"]),
                },
                "glideSpeedMps": entry.get("glideSpeedMps"),
            }
        if entry and entry.get("isuEquivalent"):
            isu_entry = _find_level(
                catalogues.get("isu"), str(entry["isuEquivalent"]), discipline
            )
            preset = _preset_from_entry(isu_entry)
            if preset:
                preset["jurisdiction"] = jurisdiction
                return preset

    age_group = athlete.get("ageGroup")
    if age_group and age_group in LEGACY_AGE_GROUP_MAP:
        legacy = LEGACY_AGE_GROUP_MAP[age_group]
        cat = catalogues.get(legacy["jurisdiction"])
        entry = _find_level(cat, legacy["levelId"], discipline)
        preset = _preset_from_entry(entry)
        if preset:
            preset["jurisdiction"] = legacy["jurisdiction"]
            preset["legacyAgeGroup"] = age_group
            return preset

    return None


def segment_factor_for_segment(segment: str | None) -> float:
    if not segment:
        return SEGMENT_FACTOR["short"]
    return SEGMENT_FACTOR.get(segment, SEGMENT_FACTOR["short"])


def segment_factor_for_program(doc: dict[str, Any] | None) -> float:
    """ISU-published factor for the program's category and gender, else the segment default."""
    doc = doc or {}
    axes = ((doc.get("ruleset") or {}).get("id") or "").split(".")
    competition = doc.get("competition") or {}
    category = competition.get("category") or (axes[3] if len(axes) > 4 else None)
    gender = competition.get("gender") or (axes[4] if len(axes) > 4 else None)
    segment = doc.get("segment") or "short"
    # Programs store female/male/mixed; the catalogue is keyed ladies/men/pairs like the rule profiles.
    discipline = doc.get("discipline") or "singles"
    if gender and discipline == "singles":
        gender = "men" if gender in ("men", "male") else "ladies"
    elif gender:
        gender = discipline
    if category and gender:
        isu = _catalogues_by_jurisdiction().get("isu")
        level = _find_level(isu, category, discipline) or {}
        factor = level.get("pcsFactors", {}).get(segment, {}).get(gender)
        if factor is not None:
            return float(factor)
    return segment_factor_for_segment(segment)


def resolve_pcs_baseline(
    athlete: dict[str, Any] | None,
    segment: str | None,
    default_factor: float | None = None,
) -> tuple[dict[str, float], PcsSource]:
    manual = (athlete or {}).get("pcsBaseline") or {}
    preset = resolve_athlete_level(athlete)

    fields = ("composition", "presentation", "skatingSkills")
    manual_count = 0
    components: dict[str, float] = {}
    for key in fields:
        val = manual.get(key)
        if val is not None:
            components[key] = float(val)
            manual_count += 1
        elif preset and preset.get("pcs"):
            components[key] = float(preset["pcs"][key])  # type: ignore[index]
        else:
            components[key] = 0.0

    source: PcsSource = "unset"
    if manual_count == len(fields):
        source = "manual"
    elif manual_count > 0:
        source = "mixed"
    elif preset and preset.get("pcs"):
        source = "age-preset"

    factor = manual.get("segmentFactor")
    if factor is None:
        factor = (
            default_factor if default_factor is not None else segment_factor_for_segment(segment)
        )
    else:
        if source == "age-preset":
            source = "mixed"
    components["segmentFactor"] = float(factor)
    return components, source


def resolve_glide_speed_mps(athlete: dict[str, Any] | None) -> float:
    planning = (athlete or {}).get("planning") or {}
    preset_name = planning.get("glideSpeedPreset")
    if preset_name == "custom":
        custom = planning.get("glideSpeedMps")
        if custom is not None and float(custom) > 0:
            return float(custom)
    if preset_name and preset_name not in ("auto", "custom") and preset_name in LEGACY_AGE_GROUP_MAP:
        legacy = LEGACY_AGE_GROUP_MAP[preset_name]
        catalogues = _catalogues_by_jurisdiction()
        entry = _find_level(
            catalogues.get(legacy["jurisdiction"]), legacy["levelId"], _discipline_track(athlete)
        )
        if entry and entry.get("glideSpeedMps"):
            return float(entry["glideSpeedMps"])

    preset = resolve_athlete_level(athlete)
    if preset and preset.get("glideSpeedMps"):
        return float(preset["glideSpeedMps"])
    return DEFAULT_GLIDE_SPEED_MPS
