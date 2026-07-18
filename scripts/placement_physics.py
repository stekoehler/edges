"""Tier-1 jump physics — combo leg validation (parity with app placementPhysics.ts)."""

from __future__ import annotations

import json
import re
from functools import lru_cache
from typing import Any

from paths import CATALOGUES

SINGLE_JUMP = re.compile(r"^(\d+)(A|T|S|Lo|F|Lz|Eu)")

JUMP_NAMES: dict[str, str] = {
    "A": "Axel",
    "T": "Toe Loop",
    "S": "Salchow",
    "Lo": "Loop",
    "F": "Flip",
    "Lz": "Lutz",
    "Eu": "Euler",
}


@lru_cache(maxsize=1)
def _physics() -> dict[str, Any]:
    return json.loads((CATALOGUES / "metadata.physics.tier1.json").read_text(encoding="utf-8"))


def parse_single_jump(code: str) -> tuple[int, str] | None:
    m = SINGLE_JUMP.match(code.strip())
    if not m:
        return None
    return int(m.group(1)), m.group(2)


def takeoff_for_type(jtype: str) -> tuple[str, str] | None:
    if jtype == "Eu":
        return ("L", "BI")
    name = JUMP_NAMES.get(jtype)
    if not name:
        return None
    jump = _physics()["jumps"].get(name)
    if not jump:
        return None
    return jump["takeoffFoot"], jump["takeoffEdge"]


def combo_internal_legs_valid(code: str) -> bool:
    legs = [parse_single_jump(seg) for seg in code.split("+")]
    legs = [leg for leg in legs if leg]
    if len(legs) < 2:
        return True

    landing = _physics()["universalLanding"]
    landing_fe = (landing["foot"], landing["edge"])

    for i in range(1, len(legs)):
        _rot, jtype = legs[i]
        takeoff = takeoff_for_type(jtype)
        if takeoff and takeoff != landing_fe:
            return False
    return True
