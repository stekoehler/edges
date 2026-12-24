"""The two prescribed solo jumps of a short program (Rule 611 a, b) — Python parity."""

from __future__ import annotations

from typing import Any

from compliance import is_axel, strip_signs
from jump_legs import parse_combo_legs

ROTATION_NAMES = ["", "single", "double", "triple", "quadruple", "quintuple"]


def solo_jump_codes(doc: dict[str, Any]) -> list[str]:
    return [
        e["element"]["code"]
        for e in doc.get("events", [])
        if e.get("kind") == "element" and e.get("element", {}).get("type") == "jump"
    ]


def _satisfies(code: str, rule: dict[str, Any]) -> bool:
    if rule.get("codes"):
        return strip_signs(code) in rule["codes"]
    legs = parse_combo_legs(code)
    return bool(legs) and legs[0]["rotations"] in rule.get("rotations", [])


def resolve_prescribed_solos(
    doc: dict[str, Any], profile: dict[str, Any]
) -> dict[str, str | None]:
    """Which solo jump fills which slot; prefers the pairing that satisfies both."""
    jumps = profile.get("jumps") or {}
    rule = jumps.get("soloJump") or {}
    axel_codes = (jumps.get("requiredAxel") or {}).get("soloCodes") or []
    solos = solo_jump_codes(doc)
    axels = [c for c in solos if strip_signs(c) in axel_codes]

    for axel in axels:
        for code in solos:
            if _satisfies(code, rule) and strip_signs(code) != strip_signs(axel):
                return {"requiredAxel": axel, "soloNonAxel": code}

    rest = list(solos)
    if axels:
        rest.remove(axels[0])
    solo = next((c for c in rest if _satisfies(c, rule)), None)
    solo = solo or next((c for c in rest if not is_axel(c)), None) or next(iter(rest), None)
    return {"requiredAxel": axels[0] if axels else None, "soloNonAxel": solo}


def evaluate_solo_jump_slots(
    doc: dict[str, Any], profile: dict[str, Any]
) -> list[tuple[str, str]]:
    jumps = profile.get("jumps") or {}
    rule = jumps.get("soloJump")
    axel_codes = (jumps.get("requiredAxel") or {}).get("soloCodes")
    if not rule or not axel_codes:
        return []

    slots = resolve_prescribed_solos(doc, profile)
    axel, solo = slots["requiredAxel"], slots["soloNonAxel"]
    if rule.get("codes"):
        wanted = " or ".join(rule["codes"])
    else:
        wanted = f"a {' or '.join(ROTATION_NAMES[r] for r in rule.get('rotations', []))} jump"

    findings = [
        ("PASS", f"Solo Axel present ({axel}).")
        if axel
        else (
            "FAIL",
            f"Solo Axel missing — needs {' or '.join(axel_codes)} on its own, "
            "outside the combination.",
        )
    ]
    if not solo:
        findings.append(("FAIL", f"Solo jump missing — needs {wanted}."))
    elif axel and strip_signs(solo) == strip_signs(axel):
        findings.append(("FAIL", f"Solo jump — {solo} repeats the solo Axel; needs {wanted}."))
    elif _satisfies(solo, rule):
        findings.append(("PASS", f"Solo jump present ({solo})."))
    else:
        findings.append(("FAIL", f"Solo jump — must be {wanted}; found {solo}."))
    return findings
