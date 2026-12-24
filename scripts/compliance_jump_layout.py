"""FS jump layout — Python parity."""

from __future__ import annotations

from typing import Any

from jump_legs import (
    euler_leg_count,
    is_combo_element,
    is_sequence_element,
    listed_legs,
)


def _classify_multi(doc: dict[str, Any]) -> tuple[list[dict[str, str]], list[dict[str, str]]]:
    combos: list[dict[str, str]] = []
    sequences: list[dict[str, str]] = []
    for e in doc.get("events", []):
        if e.get("kind") != "element":
            continue
        el = e.get("element", {})
        etype = el.get("type")
        code = el.get("code", "")
        if etype not in ("jump", "jump_combo", "jump_sequence") or "+" not in code:
            continue
        if etype == "jump":
            continue
        if is_sequence_element(etype, code):
            sequences.append({"code": code})
        elif is_combo_element(etype, code):
            combos.append({"code": code})
    return combos, sequences


def evaluate_jump_layout(
    doc: dict[str, Any], profile: dict[str, Any]
) -> list[tuple[str, str]]:
    jumps = profile.get("jumps") or {}
    layout_rule = jumps.get("layout") or {}
    alternatives = layout_rule.get("alternatives") or []
    if not alternatives:
        return []

    findings: list[tuple[str, str]] = []

    def ok(msg: str) -> None:
        findings.append(("PASS", msg))

    def fail(msg: str) -> None:
        findings.append(("FAIL", msg))

    def warn(msg: str) -> None:
        findings.append(("WARN", msg))

    combos, sequences = _classify_multi(doc)
    euler_rule = jumps.get("euler") or {}
    combo_leg_rule = jumps.get("comboLegs") or {}
    seq_rule = jumps.get("sequence") or {}

    matches = any(
        (alt.get("combos") == len(combos) and alt.get("sequences") == len(sequences))
        or (
            layout_rule.get("upTo")
            and len(combos) <= alt.get("combos", 0)
            and len(sequences) <= alt.get("sequences", 0)
        )
        for alt in alternatives
    )
    if not matches:
        opts = " or ".join(
            f"{a.get('combos', 0)} combo(s)"
            + (f" + {a.get('sequences', 0)} sequence(s)" if a.get("sequences") else "")
            for a in alternatives
        )
        fail(
            f"Jump layout — {len(combos)} combo(s) and {len(sequences)} sequence(s); "
            f"must be {'up to ' if layout_rule.get('upTo') else ''}{opts}."
        )
        return findings

    ok(f"Jump layout — {len(combos)} combo(s) and {len(sequences)} sequence(s) match profile.")

    euler_total = 0
    for e in doc.get("events", []):
        if e.get("kind") != "element":
            continue
        code = e.get("element", {}).get("code", "")
        if "+" not in code:
            continue
        euler_total += euler_leg_count(code)
        if euler_leg_count(code) > 0:
            warn("Euler — no change of foot after Euler; verify on ice.")

    max_eu = euler_rule.get("maxPerProgram")
    if max_eu is not None and euler_total > max_eu:
        fail(f"Euler — {euler_total} in program; maximum {max_eu} allowed.")
        return findings
    if euler_total > 0 and max_eu is not None:
        ok(f"Euler — {euler_total} half-loop(s) in program (max {max_eu}).")

    uses_combo_seq = len(sequences) == 1 and len(combos) == 1
    if uses_combo_seq and any(a.get("comboWithoutEuler") for a in alternatives):
        if euler_leg_count(combos[0]["code"]) > 0:
            fail("Jump layout — combo+sequence pattern requires combo without Euler.")
            return findings

    if euler_rule.get("forbidInSpCombo"):
        for item in combos:
            if euler_leg_count(item["code"]) > 0:
                fail(f"Euler — forbidden in SP jump combination ({item['code']}).")
                return findings

    combo_min = combo_leg_rule.get("min", 2)
    combo_max = combo_leg_rule.get("max", 2)
    seq_min = (seq_rule.get("legs") or {}).get("min", 2)
    seq_max = (seq_rule.get("legs") or {}).get("max", 2)
    paired_max = seq_rule.get("maxLegsWhenPairedWithThree", 2)

    long = [i["code"] for i in [*combos, *sequences] if len(listed_legs(i["code"])) > paired_max]
    if len(long) > 1 and max(combo_max, seq_max) > paired_max:
        fail(
            "Jump layout — only one combination or sequence may have three jumps; "
            f"found {' and '.join(long)}."
        )
        return findings

    for label, elements, min_n, max_n in (
        ("combination", combos, combo_min, combo_max),
        ("sequence", sequences, seq_min, seq_max),
    ):
        for item in elements:
            legs = len(listed_legs(item["code"]))
            if legs < min_n or legs > max_n:
                fail(
                    f"Jump {label} — {legs} listed legs in {item['code']}; require {min_n}–{max_n}."
                )
                return findings

    return findings


def evaluate_euler_sp_combo(
    doc: dict[str, Any], profile: dict[str, Any]
) -> list[tuple[str, str]]:
    jumps = profile.get("jumps") or {}
    euler_rule = jumps.get("euler") or {}
    if not euler_rule.get("forbidInSpCombo") or jumps.get("layout"):
        return []

    findings: list[tuple[str, str]] = []

    def fail(msg: str) -> None:
        findings.append(("FAIL", msg))

    for e in doc.get("events", []):
        if e.get("kind") != "element":
            continue
        el = e.get("element", {})
        code = el.get("code", "")
        if is_combo_element(el.get("type"), code) and euler_leg_count(code) > 0:
            fail(f"Euler — forbidden in SP jump combination ({code}).")
            return findings
    return findings
