"""Scoring engine — catalogue tables passed in; no embedded data paths."""

from __future__ import annotations

from typing import Any


def index_catalogue(cat: dict[str, Any]) -> tuple[dict, dict, dict]:
    jump = {j["code"]: j for j in cat["jumps"]}
    spin = {s["code"]: s for s in cat["spins"]}
    seq = {s["code"]: s for s in cat["sequences"]}
    return jump, spin, seq


def jump_value(code: str, jump: dict[str, Any]) -> float:
    sign = ""
    for s in ("<<", "<"):
        if code.endswith(s):
            sign = s
            code = code[: -len(s)]
            break
    if code.endswith("e"):
        code = code[:-1]
    elif code.endswith("!"):
        code = code[:-1]
    if code.endswith("q"):
        code = code[:-1]
    base = jump[code]["baseValue"]
    if sign == "<<":
        rev = jump[code]["revolutions"]
        if rev > 1:
            lower = code.replace(str(rev), str(rev - 1), 1)
            return jump.get(lower, {}).get("baseValue", 0.0)
        return 0.0
    if sign == "<":
        return round(base * 0.8, 2)
    return base


def combo_value(code: str, jump: dict[str, Any]) -> float:
    parts = code.replace("+SEQ", "").split("+")
    return round(sum(jump_value(p, jump) for p in parts), 2)


def element_value(
    code: str,
    *,
    jump: dict[str, Any],
    spin: dict[str, Any],
    seq: dict[str, Any],
) -> float:
    for k in sorted(spin, key=len, reverse=True):
        if code.startswith(k):
            lvl = code[len(k) :] or "B"
            return spin[k]["levels"].get(lvl, 0.0)
    for k in seq:
        if code.startswith(k):
            lvl = code[len(k) :] or "1"
            return seq[k]["levels"].get(lvl, 0.0)
    if "+" in code:
        return combo_value(code, jump)
    return jump_value(code, jump)
