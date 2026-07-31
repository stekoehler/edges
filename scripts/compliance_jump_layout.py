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
        alt.get("combos") == len(combos) and alt.get("sequences") == len(sequences)
        for alt in alternatives
    )
    if not matches:
        opts = " or ".join(
            f"{a.get('combos', 0)} combo(s)"
            + (f" + {a.get('sequences', 0)} sequence(s)" if a.get("sequences") else "")
            for a in alternatives
        )
        fail(
            f"Jump layout — {len(combos)} combo(s) and {len(sequences)} sequence(s); must be {opts}."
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
    paired_max = seq_rule.get("maxLegsWhenPairedWithThree", 2)

    for item in combos:
        legs = listed_legs(item["code"])
        eff_max = max(combo_max, 3) if uses_combo_seq else combo_max
        if uses_combo_seq:
            seq_legs = len(listed_legs(sequences[0]["code"]))
            if seq_legs >= 3:
                eff_max = paired_max
            elif len(legs) >= 3 and seq_legs > paired_max:
                fail(
                    f"Jump sequence — {seq_legs} listed legs; max {paired_max} when combo has 3 jumps."
                )
                return findings
        if len(legs) < combo_min or len(legs) > eff_max:
            fail(
                f"Jump combination — {len(legs)} listed legs in {item['code']}; require {combo_min}–{eff_max}."
            )
            return findings

    for item in sequences:
        legs = listed_legs(item["code"])
        seq_min = (seq_rule.get("legs") or {}).get("min", 2)
        seq_max = (seq_rule.get("legs") or {}).get("max", 2)
        eff_max = max(seq_max, 3) if uses_combo_seq else seq_max
        if uses_combo_seq:
            combo_legs = len(listed_legs(combos[0]["code"]))
            if combo_legs >= 3:
                eff_max = paired_max
            elif len(legs) >= 3 and combo_legs > paired_max:
                fail(
                    f"Jump combination — {combo_legs} listed legs; max {paired_max} when sequence has 3 jumps."
                )
                return findings
        if len(legs) < seq_min or len(legs) > eff_max:
            fail(
                f"Jump sequence — {len(legs)} listed legs in {item['code']}; require {seq_min}–{eff_max}."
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
