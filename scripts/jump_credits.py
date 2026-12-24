"""Second-half factor and repeated-solo reduction — mirrors app/src/lib/engine/jumpCredits.ts."""

from __future__ import annotations

from typing import Any

from jump_legs import listed_legs
from scoring import round_points

JUMP_TYPES = ("jump", "jump_combo", "jump_sequence")


def jump_credits(
    doc: dict[str, Any], profile: dict[str, Any] | None
) -> dict[str, tuple[float, float]]:
    """Event id → (repeat factor, second-half factor); 1.0 means unchanged."""
    rules = (profile or {}).get("jumps") or {}
    half_rule = rules.get("secondHalfBonus")
    solo_rule = rules.get("repeatedSolo")
    if not profile or not (half_rule or solo_rule):
        return {}

    events = sorted(
        (
            e
            for e in doc.get("events", [])
            if e.get("kind") == "element" and (e.get("element") or {}).get("type") in JUMP_TYPES
        ),
        key=lambda e: e["time"]["startSec"],
    )
    min_rotations = (solo_rule or {}).get("minRotations", 0)
    jumps = [
        {
            "id": e["id"],
            "start": e["time"]["startSec"],
            "solo": e["element"]["type"] == "jump",
            "keys": [
                f"{leg['rotations']}{leg['type']}"
                for leg in listed_legs(e["element"]["code"])
                if leg["rotations"] >= min_rotations
            ],
        }
        for e in events
    ]

    # Rule 353: the half is measured on the required time, not on the length of the music.
    half = profile["durationSec"]["target"] / 2
    late: set[str] = set()
    if half_rule:
        second_half = [j["id"] for j in jumps if j["start"] >= half]
        late = set(second_half[-half_rule["lastElements"] :])
    in_multi = {key for j in jumps if not j["solo"] for key in j["keys"]}

    done_solo: set[str] = set()
    credits: dict[str, tuple[float, float]] = {}
    for j in jumps:
        key = j["keys"][0] if j["solo"] and j["keys"] else None
        repeated = key is not None and key in done_solo and key not in in_multi
        if key:
            done_solo.add(key)
        credits[j["id"]] = (
            solo_rule["factor"] if repeated and solo_rule else 1.0,
            half_rule["factor"] if j["id"] in late else 1.0,
        )
    return credits


def credited_base_value(base: float, credit: tuple[float, float] | None) -> float:
    """Each factor is applied and rounded on its own, as the protocol does."""
    for factor in credit or ():
        if factor != 1.0:
            base = round_points(base * factor)
    return base
