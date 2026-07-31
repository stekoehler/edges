"""Age eligibility vs profile category — Python parity."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
ISU_PATH = ROOT / "data" / "catalogues" / "age-groups.isu.json"


def _load_isu_levels() -> list[dict[str, Any]]:
    return json.loads(ISU_PATH.read_text(encoding="utf-8")).get("levels", [])


def _level_for_category(category: str) -> dict[str, Any] | None:
    for level in _load_isu_levels():
        if level.get("id") == category:
            return level
    return None


def evaluate_age_eligibility(
    doc: dict[str, Any],
    requirements_profile: dict[str, Any],
    athlete: dict[str, Any] | None,
) -> list[tuple[str, str]]:
    category = requirements_profile.get("category")
    if not category:
        return []

    level = _level_for_category(category)
    if not level or not level.get("eligibility"):
        return []

    findings: list[tuple[str, str]] = []

    def push(status: str, msg: str) -> None:
        findings.append((status, msg))

    if not athlete or athlete.get("age") is None:
        push("WARN", "Age eligibility — set skater age on Athlete tab to verify category eligibility.")
        return findings

    gender = (doc.get("competition") or {}).get("gender")
    by_gender = level["eligibility"].get("byGender") or {}
    bounds = by_gender.get(gender or "ladies") or by_gender.get("ladies")
    if not bounds:
        return findings

    if not gender and by_gender:
        push("WARN", "Age eligibility — set program gender to verify age eligibility.")
        return findings

    age = int(athlete["age"])
    label = level.get("label", category)
    gender_label = gender or "ladies"

    if bounds.get("minAge") is not None and age < bounds["minAge"]:
        push(
            "FAIL",
            f"Age eligibility — age {age} below {label} minimum ({bounds['minAge']}) for {gender_label}.",
        )
        return findings

    if bounds.get("maxAge") is not None and age > bounds["maxAge"]:
        push(
            "FAIL",
            f"Age eligibility — age {age} exceeds {label} maximum ({bounds['maxAge']}) for {gender_label}.",
        )
        return findings

    if bounds.get("maxAge") is not None and age == bounds["maxAge"]:
        season = (doc.get("competition") or {}).get("season", "this")
        push(
            "WARN",
            f"Age eligibility — age {age} at maximum; verify July 1 birth date for {season} season.",
        )
    else:
        min_a = bounds.get("minAge", "—")
        max_a = bounds.get("maxAge", "—")
        push(
            "PASS",
            f"Age eligibility — age {age} within {label} bounds ({min_a}–{max_a}) for {gender_label}.",
        )

    return findings
