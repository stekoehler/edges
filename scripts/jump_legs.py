"""Shared jump leg parsing — Python parity."""

from __future__ import annotations

import re
from typing import Any

SINGLE_JUMP = re.compile(r"^(\d+)(A|T|S|Lo|F|Lz|Eu)")


def parse_single_jump(code: str) -> tuple[int, str] | None:
    m = SINGLE_JUMP.match(code.strip())
    if not m:
        return None
    return int(m.group(1)), m.group(2)


def parse_combo_legs(code: str) -> list[dict[str, Any]]:
    legs: list[dict[str, Any]] = []
    for raw in re.sub(r"\+SEQ$", "", code, flags=re.IGNORECASE).split("+"):
        raw = raw.strip()
        if not raw:
            continue
        parsed = parse_single_jump(raw)
        if not parsed:
            legs.append({"rotations": 0, "type": "", "raw": raw})
        else:
            legs.append({"rotations": parsed[0], "type": parsed[1], "raw": raw})
    return legs


def is_sequence_code(code: str) -> bool:
    return bool(re.search(r"\+SEQ$", code.strip(), re.IGNORECASE))


def is_sequence_element(etype: str | None, code: str) -> bool:
    return etype == "jump_sequence" or is_sequence_code(code)


def is_combo_element(etype: str | None, code: str) -> bool:
    if etype == "jump":
        return False
    if is_sequence_element(etype, code):
        return False
    return etype == "jump_combo" or "+" in code


def listed_legs(code: str, exclude_euler: bool = True) -> list[dict[str, Any]]:
    legs = parse_combo_legs(code)
    if exclude_euler:
        return [l for l in legs if l["type"] and l["type"] != "Eu"]
    return [l for l in legs if l["type"]]


def euler_leg_count(code: str) -> int:
    return sum(1 for l in parse_combo_legs(code) if l["type"] == "Eu")
