#!/usr/bin/env python3
"""Novice FS variety jump bonus — scoring/optimizer only, not compliance."""

from __future__ import annotations

import re
from typing import Any

DEFAULT_VARIETY_TYPES = ("A", "T", "S", "Lo", "F", "Lz")
SINGLE_JUMP = re.compile(r"^(\d+)(A|T|S|Lo|F|Lz|Eu)")


def _parse_single_jump(code: str) -> tuple[int, str] | None:
    m = SINGLE_JUMP.match(code.strip())
    if not m:
        return None
    return int(m.group(1)), m.group(2)


def _combo_legs(code: str) -> list[str]:
    return [leg.strip() for leg in code.replace("+SEQ", "").split("+") if leg.strip()]


def jump_legs_from_program(doc: dict[str, Any]) -> list[str]:
    legs: list[str] = []
    for event in doc.get("events", []):
        if event.get("kind") != "element" or not event.get("element"):
            continue
        el = event["element"]
        etype = el.get("type") or ""
        if etype not in ("jump", "jump_combo", "jump_sequence"):
            continue
        code = el.get("code") or ""
        if etype == "jump":
            legs.append(code)
        elif "+" in code:
            legs.extend(_combo_legs(code))
        else:
            legs.append(code)
    return legs


def collect_jump_types(doc: dict[str, Any]) -> set[str]:
    types: set[str] = set()
    for leg in jump_legs_from_program(doc):
        parsed = _parse_single_jump(leg)
        if not parsed or parsed[1] == "Eu":
            continue
        types.add(parsed[1])
    return types


def _required_types(profile: dict[str, Any]) -> tuple[str, ...]:
    configured = (profile.get("jumps") or {}).get("varietyBonus", {}).get("types")
    if configured:
        return tuple(configured)
    return DEFAULT_VARIETY_TYPES


def variety_bonus_config(profile: dict[str, Any] | None) -> dict[str, Any] | None:
    if not profile:
        return None
    return (profile.get("jumps") or {}).get("varietyBonus")


def missing_variety_types(doc: dict[str, Any], profile: dict[str, Any] | None) -> list[str]:
    config = variety_bonus_config(profile)
    if not config or not profile:
        return []
    present = collect_jump_types(doc)
    return [t for t in _required_types(profile) if t not in present]


def variety_bonus_points(doc: dict[str, Any], profile: dict[str, Any] | None) -> float:
    config = variety_bonus_config(profile)
    if not config or missing_variety_types(doc, profile):
        return 0.0
    return float(config.get("points") or 0)
