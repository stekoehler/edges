"""Structured jump combination rules — Python parity."""

from __future__ import annotations

import re
from typing import Any

from compliance import is_axel, strip_signs

SINGLE_JUMP = re.compile(r"^(\d+)(A|T|S|Lo|F|Lz|Eu)")


def parse_single_jump(code: str) -> tuple[int, str] | None:
    m = SINGLE_JUMP.match(code.strip())
    if not m:
        return None
    return int(m.group(1)), m.group(2)


def parse_combo_legs(code: str) -> list[dict[str, Any]]:
    legs: list[dict[str, Any]] = []
    for raw in code.replace("+SEQ", "").split("+"):
        raw = raw.strip()
        if not raw:
            continue
        parsed = parse_single_jump(raw)
        if not parsed:
            legs.append({"rotations": 0, "type": "", "raw": raw})
        else:
            legs.append({"rotations": parsed[0], "type": parsed[1], "raw": raw})
    return legs


def solo_jump_codes(doc: dict[str, Any]) -> list[str]:
    return [
        e["element"]["code"]
        for e in doc.get("events", [])
        if e.get("kind") == "element" and e.get("element", {}).get("type") == "jump"
    ]


def resolve_jump_slots(doc: dict[str, Any], profile: dict[str, Any]) -> dict[str, str | None]:
    solo_jumps = solo_jump_codes(doc)
    req_axel = (profile.get("jumps") or {}).get("requiredAxel") or {}

    required_axel: str | None = None
    if req_axel.get("axelType"):
        required_axel = next((c for c in solo_jumps if is_axel(c)), None)
    elif req_axel.get("code"):
        required_axel = next((c for c in solo_jumps if strip_signs(c) == req_axel["code"]), None)

    solo_non_axel: str | None = None
    for code in solo_jumps:
        if is_axel(code):
            continue
        if required_axel and strip_signs(code) == strip_signs(required_axel):
            continue
        solo_non_axel = code
        break

    return {"requiredAxel": required_axel, "soloNonAxel": solo_non_axel}


def _leg_matches_pattern(legs: list[dict[str, Any]], pattern: str) -> bool:
    if len(legs) != 2:
        return False
    a, b = legs
    if pattern == "double+double":
        return a["rotations"] == 2 and b["rotations"] == 2
    if pattern == "double+triple":
        return a["rotations"] == 2 and b["rotations"] == 3
    return False


def _leg_matches_slot(leg: dict[str, Any], slot_code: str) -> bool:
    parsed = parse_single_jump(slot_code)
    if not parsed:
        return strip_signs(leg["raw"]) == strip_signs(slot_code)
    if is_axel(slot_code):
        return leg["type"] == "A"
    return leg["type"] == parsed[1] and leg["rotations"] == parsed[0]


def evaluate_jump_combination(
    doc: dict[str, Any], profile: dict[str, Any]
) -> list[tuple[str, str]]:
    combo_rule = (profile.get("jumps") or {}).get("combination") or {}
    structured = any(
        combo_rule.get(k)
        for k in ("legs", "patterns", "secondJump", "forbidRepeatOf", "forbidTypes")
    )
    if not structured:
        return []

    findings: list[tuple[str, str]] = []

    def ok(msg: str) -> None:
        findings.append(("PASS", msg))

    def fail(msg: str) -> None:
        findings.append(("FAIL", msg))

    def warn(msg: str) -> None:
        findings.append(("WARN", msg))

    combos = [
        e
        for e in doc.get("events", [])
        if e.get("kind") == "element"
        and e.get("element", {}).get("type") in ("jump_combo", "jump_sequence")
    ]
    expected_count = combo_rule.get("count", 0)
    if len(combos) != expected_count:
        fail(f"Jump combination — {len(combos)} combo(s); profile requires {expected_count}.")
        return findings
    if expected_count == 0:
        return findings

    code = combos[0]["element"]["code"]
    legs = [l for l in parse_combo_legs(code) if l["type"]]

    if combo_rule.get("legs") is not None and len(legs) != combo_rule["legs"]:
        fail(f"Jump combination — expected {combo_rule['legs']} legs; found {len(legs)} in {code}.")
        return findings

    patterns = combo_rule.get("patterns") or []
    if patterns and not any(_leg_matches_pattern(legs, p) for p in patterns):
        fail(f"Jump combination — must match {' or '.join(patterns)}; found {code}.")
        return findings

    second = combo_rule.get("secondJump") or {}
    if second and len(legs) >= 2:
        leg = legs[1]
        type_ok = not second.get("type") or leg["type"] == second["type"]
        min_ok = second.get("minRot") is None or leg["rotations"] >= second["minRot"]
        max_ok = second.get("maxRot") is None or leg["rotations"] <= second["maxRot"]
        if type_ok and min_ok and max_ok:
            ok(f"Jump combination — second leg {leg['raw']} satisfies Toe Loop requirement.")
        else:
            fail(f"Jump combination — second leg must be double or triple Toe Loop; found {leg['raw']}.")

    slots = resolve_jump_slots(doc, profile)
    missing: list[str] = []
    forbid = combo_rule.get("forbidRepeatOf") or []
    if "requiredAxel" in forbid and not slots["requiredAxel"]:
        missing.append("required axel solo")
    if "soloNonAxel" in forbid and not slots["soloNonAxel"]:
        missing.append("solo non-axel jump")
    if missing:
        warn(f"Jump combination — cannot verify repeat rules until {' and '.join(missing)} assigned.")
        return findings

    for leg in legs:
        if leg["type"] in (combo_rule.get("forbidTypes") or []):
            fail(f"Jump combination — forbidden jump type {leg['type']} in {code}.")
            return findings
        if slots["requiredAxel"] and "requiredAxel" in forbid:
            if _leg_matches_slot(leg, slots["requiredAxel"]):
                fail(f"Jump combination — {leg['raw']} repeats required axel solo ({slots['requiredAxel']}).")
                return findings
        if slots["soloNonAxel"] and "soloNonAxel" in forbid:
            if _leg_matches_slot(leg, slots["soloNonAxel"]):
                fail(f"Jump combination — {leg['raw']} repeats solo non-axel jump ({slots['soloNonAxel']}).")
                return findings

    ok(f"Jump combination — {code}; second leg Toe Loop; no repeat of axel or solo jump.")
    return findings
