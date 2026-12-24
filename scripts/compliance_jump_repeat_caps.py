"""Jump repeat and rotation caps — Python parity."""

from __future__ import annotations

from typing import Any

from jump_legs import is_combo_element, is_sequence_element, listed_legs, parse_combo_legs


def _collect_executions(doc: dict[str, Any]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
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
                    out.append(
                        {
                            "type": leg["type"],
                            "rotations": leg["rotations"],
                            "key": f"{leg['rotations']}{leg['type']}",
                            "inMulti": False,
                        }
                    )
        elif is_combo_element(etype, code) or is_sequence_element(etype, code):
            for leg in listed_legs(code):
                out.append(
                    {
                        "type": leg["type"],
                        "rotations": leg["rotations"],
                        "key": f"{leg['rotations']}{leg['type']}",
                        "inMulti": True,
                    }
                )
    return out


def evaluate_jump_repeat_caps(
    doc: dict[str, Any], profile: dict[str, Any]
) -> list[tuple[str, str]]:
    caps = (profile.get("jumps") or {}).get("repeatCaps") or {}
    if not caps:
        return []

    findings: list[tuple[str, str]] = []

    def ok(msg: str) -> None:
        findings.append(("PASS", msg))

    def fail(msg: str) -> None:
        findings.append(("FAIL", msg))

    executions = _collect_executions(doc)
    if not executions:
        return findings

    max_rot = caps.get("maxRotations")
    if max_rot is not None:
        over = [e for e in executions if e["rotations"] > max_rot]
        if over:
            label = "Triple/quadruple" if max_rot == 2 else "Quadruple"
            fail(f"{label} jump not permitted — {over[0]['key']} exceeds max {max_rot} rotations.")
            return findings
        ok(f"Jump rotations — all within max {max_rot} rotations.")

    if caps.get("forbidQuadruple"):
        quad = [e for e in executions if e["rotations"] >= 4]
        if quad:
            fail(f"Quadruple jump not permitted — {quad[0]['key']}.")
            return findings

    if caps.get("forbidQuintInMulti"):
        quint = next((e for e in executions if e["inMulti"] and e["rotations"] >= 5), None)
        if quint:
            fail(
                f"Quintuple jump {quint['key']} — allowed as a solo jump only, "
                "not in a combination or sequence."
            )
            return findings

    basic = caps.get("basicRepeat")
    if basic:
        singles = [e for e in executions if e["rotations"] == 1]
        doubles = [e for e in executions if e["rotations"] == 2]
        single_keys = {e["key"] for e in singles}
        double_keys = {e["key"] for e in doubles}
        single_repeat = sum(1 for k in single_keys if sum(1 for e in singles if e["key"] == k) == 2)
        double_repeat = sum(1 for k in double_keys if sum(1 for e in doubles if e["key"] == k) == 2)
        for k in single_keys:
            n = sum(1 for e in singles if e["key"] == k)
            if n > 2:
                fail(f"Jump repeat — {k} appears {n}×; maximum 2.")
                return findings
        for k in double_keys:
            n = sum(1 for e in doubles if e["key"] == k)
            if n > 2:
                fail(f"Jump repeat — {k} appears {n}×; maximum 2.")
                return findings
        if single_repeat > basic.get("oneSingle", 1):
            fail(f"Jump repeat — more than one single jump type repeated (max {basic.get('oneSingle', 1)}).")
            return findings
        if double_repeat > basic.get("oneDouble", 1):
            fail(f"Jump repeat — more than one double jump type repeated (max {basic.get('oneDouble', 1)}).")
            return findings
        ok("Jump repeat — basic novice repeat rules satisfied.")

    max_per_type = caps.get("maxPerType")
    if max_per_type is not None:
        by_type: dict[str, int] = {}
        for e in executions:
            by_type[e["type"]] = by_type.get(e["type"], 0) + 1
        for t, n in by_type.items():
            if n > max_per_type:
                fail(f"Jump type {t} appears {n}× (max {max_per_type}).")
                return findings
        ok(f"Jump types — each type at most {max_per_type}×.")

    max_same = caps.get("maxExecutionsSameJump")
    if max_same is not None:
        by_key: dict[str, int] = {}
        for e in executions:
            if e["rotations"] < caps.get("maxExecutionsMinRotations", 0):
                continue
            by_key[e["key"]] = by_key.get(e["key"], 0) + 1
        for key, n in by_key.items():
            if n > max_same:
                fail(f"Jump {key} executed {n}× (max {max_same}).")
                return findings
        ok(f"Jump executions — each jump at most {max_same}×.")

    for label, min_rotations, max_n in (
        ("triple or quadruple", 3, caps.get("maxRepeatedTriplesUp")),
        ("quadruple", 4, caps.get("maxRepeatedQuadsUp")),
    ):
        if max_n is None:
            continue
        keys = [e["key"] for e in executions if e["rotations"] >= min_rotations]
        repeated = [k for k in dict.fromkeys(keys) if keys.count(k) > 1]
        if len(repeated) > max_n:
            fail(
                f"Jump repeat — {len(repeated)} {label} jumps repeated "
                f"({', '.join(repeated)}); maximum {max_n}."
            )
            return findings
        ok(f"Jump repeat — {len(repeated)} {label} jumps repeated (maximum {max_n}).")

    max_in_multi = caps.get("tripleRepeatInMulti")
    if max_in_multi is not None:
        solo = {e["key"] for e in executions if not e["inMulti"] and e["rotations"] >= 3}
        n = sum(1 for e in executions if e["inMulti"] and e["key"] in solo)
        if n > max_in_multi:
            fail(
                f"Triple repeat in combo/sequence — {n} repeated triple legs (max {max_in_multi})."
            )
            return findings

    return findings
