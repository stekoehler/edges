"""Structured jump combination rules — Python parity."""

from __future__ import annotations

from typing import Any

from compliance import is_axel, strip_signs
from compliance_solo_jump_slots import resolve_prescribed_solos, solo_jump_codes
from jump_legs import is_combo_element, listed_legs, parse_combo_legs, parse_single_jump


def resolve_jump_slots(doc: dict[str, Any], profile: dict[str, Any]) -> dict[str, str | None]:
    if (profile.get("jumps") or {}).get("soloJump"):
        return resolve_prescribed_solos(doc, profile)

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


ROTATIONS = {"single": 1, "double": 2, "triple": 3, "quad": 4}


def _leg_matches_pattern(legs: list[dict[str, Any]], pattern: str) -> bool:
    """"A double jump and a triple jump" is either order: 3S+2T is as legal as 2A+3T."""
    wanted = sorted(ROTATIONS.get(word, 0) for word in pattern.split("+"))
    return wanted == sorted(leg["rotations"] for leg in legs)


def _leg_matches_slot(leg: dict[str, Any], slot_code: str) -> bool:
    parsed = parse_single_jump(slot_code)
    if not parsed:
        return strip_signs(leg["raw"]) == strip_signs(slot_code)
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
        and is_combo_element(e.get("element", {}).get("type"), e.get("element", {}).get("code", ""))
    ]
    expected_count = combo_rule.get("count", 0)
    if len(combos) != expected_count:
        fail(f"Jump combination — {len(combos)} combo(s); profile requires {expected_count}.")
        return findings
    if expected_count == 0:
        return findings

    code = combos[0]["element"]["code"]
    legs = [l for l in listed_legs(code, exclude_euler=False) if l["type"]]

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
            return findings

    slots = resolve_jump_slots(doc, profile)
    missing: list[str] = []
    forbid = combo_rule.get("forbidRepeatOf") or []
    if "requiredAxel" in forbid and not slots["requiredAxel"]:
        missing.append("required axel solo")
    if "soloNonAxel" in forbid and not slots["soloNonAxel"]:
        missing.append("solo non-axel jump")
    if missing:
        warn(f"Jump combination — cannot verify repeat rules until {' and '.join(missing)} assigned.")
        # As in the TypeScript engine: one unresolved slot must not stop the other being checked.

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

    if not missing:
        ok(f"Jump combination — {code}; no repeat of axel or solo jump.")
    return findings
