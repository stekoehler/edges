"""Scoring engine — catalogue tables passed in; no embedded data paths."""

from __future__ import annotations

import math
import re
from typing import Any


def index_catalogue(cat: dict[str, Any]) -> tuple[dict, dict, dict]:
    jump = {j["code"]: j for j in cat["jumps"]}
    spin = {s["code"]: s for s in cat["spins"]}
    seq = {s["code"]: s for s in cat["sequences"]}
    return jump, spin, seq


def round_points(value: float) -> float:
    """ISU rounding: half away from zero, tolerant of float noise (e.g. 1.425 -> 1.43)."""
    return math.copysign(math.floor(abs(value) * 100 + 0.5 + 1e-7) / 100, value) + 0.0


REDUCED = 0.8  # "<" or "e" alone
REDUCED_TWICE = 0.6  # both
REDUCED_SPIN = 0.75  # "V"
GOE_STEP_SHARE = 0.1

_JUMP = re.compile(r"^(\d?(?:Lo|Lz|Eu|T|S|F|A))([<!eq]*)$")


def split_jump_signs(code: str) -> tuple[str, str]:
    m = _JUMP.match(code.strip())
    if not m:
        return code, ""
    return ("1Eu" if m[1] == "Eu" else m[1]), m[2]


def jump_value(code: str, jump: dict[str, Any]) -> float:
    clean, signs = split_jump_signs(code)
    entry = jump[clean]
    wrong_edge = "e" in signs
    if "<<" in signs:
        lower = f"{entry['revolutions'] - 1}{clean[1:]}"
        value = entry.get("downgradedValue", jump.get(lower, {}).get("baseValue", 0.0))
        return round_points(value * REDUCED) if wrong_edge else value
    under = "<" in signs
    if wrong_edge and under:
        return round_points(entry["baseValue"] * REDUCED_TWICE)
    if wrong_edge or under:
        return round_points(entry["baseValue"] * REDUCED)
    return entry["baseValue"]


def _combo_parts(code: str) -> list[str]:
    return [p.strip() for p in code.replace("+SEQ", "").split("+")]


def combo_value(code: str, jump: dict[str, Any]) -> float:
    return round_points(sum(jump_value(p, jump) for p in _combo_parts(code)))


def _levelled_element(
    code: str, table: dict[str, Any], default_level: str
) -> tuple[float, float | None] | None:
    for key in sorted(table, key=len, reverse=True):
        if not code.startswith(key):
            continue
        rest = code[len(key) :]
        reduced = rest.endswith("V")
        level = (rest[:-1] if reduced else rest) or default_level
        value = table[key]["levels"].get(level, 0.0)
        return (
            round_points(value * REDUCED_SPIN) if reduced else value,
            table[key].get("goeStep"),
        )
    return None


def _levelled(code: str, spin: dict[str, Any], seq: dict[str, Any]) -> tuple[float, float | None] | None:
    # A choreographic spin has no levels, so a bare "ChSp" is its only one.
    return _levelled_element(code, spin, "1" if code.startswith("Ch") else "B") or _levelled_element(
        code, seq, "1"
    )


def element_value(
    code: str,
    *,
    jump: dict[str, Any],
    spin: dict[str, Any],
    seq: dict[str, Any],
) -> float:
    levelled = _levelled(code, spin, seq)
    if levelled:
        return levelled[0]
    return combo_value(code, jump) if "+" in code else jump_value(code, jump)


def goe_points(
    code: str,
    goe: float,
    base_value: float,
    *,
    jump: dict[str, Any],
    spin: dict[str, Any],
    seq: dict[str, Any],
) -> float:
    """10% of base value per GOE step, or the fixed step of a choreographic element.

    A combination uses its most difficult jump, signs included (Rule 353).
    """
    levelled = _levelled(code, spin, seq)
    if levelled and levelled[1] is not None:
        return round_points(levelled[1] * goe)
    base = max(jump_value(p, jump) for p in _combo_parts(code)) if "+" in code else base_value
    return round_points(base * GOE_STEP_SHARE * goe)
