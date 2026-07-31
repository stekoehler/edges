"""Advanced Novice achievement bonus — Python parity."""

from __future__ import annotations

from typing import Any

from jump_legs import listed_legs, parse_combo_legs


def _legs_in_order(doc: dict[str, Any]) -> list[dict[str, Any]]:
    legs: list[dict[str, Any]] = []
    for e in doc.get("events", []):
        if e.get("kind") != "element":
            continue
        el = e.get("element", {})
        etype = el.get("type")
        code = el.get("code", "")
        if etype not in ("jump", "jump_combo", "jump_sequence"):
            continue
        if etype == "jump":
            for leg in parse_combo_legs(code):
                if leg["type"] and leg["type"] != "Eu":
                    legs.append(
                        {"raw": leg["raw"], "type": leg["type"], "rotations": leg["rotations"]}
                    )
        elif "+" in code:
            for leg in listed_legs(code):
                legs.append(
                    {"raw": leg["raw"], "type": leg["type"], "rotations": leg["rotations"]}
                )
    return legs


def _leg_matches(leg: dict[str, Any], match: dict[str, Any]) -> bool:
    if match.get("type") and leg["type"] != match["type"]:
        return False
    if match.get("rotations") is not None and leg["rotations"] != match["rotations"]:
        return False
    if match.get("minRotations") is not None and leg["rotations"] < match["minRotations"]:
        return False
    return True


def achievement_bonus_points(doc: dict[str, Any], profile: dict[str, Any] | None) -> float:
    if not profile:
        return 0.0
    config = (profile.get("jumps") or {}).get("achievementBonus") or {}
    slots = config.get("slots") or []
    if not slots:
        return 0.0

    legs = _legs_in_order(doc)
    used_triple_types: set[str] = set()
    used_indices: set[int] = set()
    earned = 0.0
    max_total = config.get("maxTotal") or sum(s.get("points", 1) for s in slots)

    for slot in slots:
        if earned >= max_total:
            break
        max_awards = slot.get("maxAwards", 1)
        slot_awards = 0
        for i, leg in enumerate(legs):
            if earned >= max_total or slot_awards >= max_awards:
                break
            if i in used_indices:
                continue
            match = slot.get("match") or {}
            if not _leg_matches(leg, match):
                continue
            if match.get("minRotations") is not None and leg["rotations"] >= 3:
                if slot.get("distinctBy") == "type" and leg["type"] in used_triple_types:
                    continue
            used_indices.add(i)
            earned += slot.get("points", 1)
            slot_awards += 1
            if leg["rotations"] >= 3:
                used_triple_types.add(leg["type"])

    return earned
