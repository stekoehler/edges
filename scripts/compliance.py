"""Compliance engine — rules live in profile data; this module has no hardcoded requirements."""

from __future__ import annotations

import re
from typing import Any

from variety_bonus import jump_legs_from_program


def strip_signs(code: str) -> str:
    for s in ("<<", "<", "e", "!", "q"):
        code = code.replace(s, "")
    return code


def is_axel(code: str) -> bool:
    return strip_signs(code).endswith("A")


def abbrev_spin(code: str) -> str:
    return re.sub(r"[B1234]$", "", code)


SPIN_TYPE_ORDER = ("CoSp", "SSp", "CSp", "LSp", "USp")
SPIN_LEVELS = frozenset({"0", "B", "1", "2", "3", "4"})


def parse_spin_code(code: str) -> dict[str, Any] | None:
    rest = re.sub(r"[V*]+$", "", code)
    fly_in = False
    change_foot = False
    if rest.startswith("F"):
        fly_in = True
        rest = rest[1:]
    if rest.startswith("C"):
        change_foot = True
        rest = rest[1:]
    for spin_type in SPIN_TYPE_ORDER:
        if not rest.startswith(spin_type):
            continue
        level = rest[len(spin_type) :]
        if level in SPIN_LEVELS:
            return {
                "flyIn": fly_in,
                "changeFoot": change_foot,
                "type": spin_type,
                "level": level,
            }
    return None


def spin_code_has_features(code: str) -> bool:
    parsed = parse_spin_code(code)
    if not parsed:
        return False
    return bool(parsed["flyIn"] or parsed["changeFoot"] or parsed["type"] == "CoSp")


def _spin_codes(elements: list[dict[str, Any]]) -> list[str]:
    return [e["element"]["code"] for e in elements if e["element"].get("type") == "spin"]


def _match_spin_codes(codes: list[str], matcher: dict[str, Any]) -> bool:
    op = matcher.get("op")
    value = matcher.get("value", "")
    if op == "prefix":
        return any(c.startswith(value) for c in codes)
    if op == "contains":
        return any(value in c for c in codes)
    if op == "abbrev_not_prefix":
        return any(not abbrev_spin(c).startswith(value) for c in codes)
    raise ValueError(f"Unknown spin matcher op: {op!r}")


def check(
    doc: dict[str, Any],
    profile: dict[str, Any],
    athlete: dict[str, Any] | None = None,
) -> list[tuple[str, str]]:
    findings: list[tuple[str, str]] = []

    def ok(msg: str) -> None:
        findings.append(("PASS", msg))

    def err(msg: str) -> None:
        findings.append(("FAIL", msg))

    els = [e for e in doc["events"] if e["kind"] == "element"]
    d = doc["music"]["durationSec"]
    tgt = profile["durationSec"]
    if abs(d - tgt["target"]) <= tgt["toleranceSec"]:
        ok(f"Duration {d}s within {tgt['target']}±{tgt['toleranceSec']}s.")
    else:
        err(f"Duration {d}s outside {tgt['target']}±{tgt['toleranceSec']}s.")

    jp = profile.get("jumps", {})
    jump_passes = [
        e for e in els if e["element"]["type"] in ("jump", "jump_combo", "jump_sequence")
    ]
    if "passes" in jp:
        if len(jump_passes) == jp["passes"]:
            ok(f"{len(jump_passes)} jumping passes (need {jp['passes']}).")
        else:
            err(f"{len(jump_passes)} jumping passes; profile requires {jp['passes']}.")

    solo_jumps = [e["element"]["code"] for e in els if e["element"]["type"] == "jump"]
    req_axel = jp.get("requiredAxel") or {}
    if req_axel.get("axelType"):
        # Check individual jump legs, not raw pass codes — a combo code like "1A+1Eu+2S"
        # doesn't itself end in "A" even though its first leg is an Axel.
        legs = jump_legs_from_program(doc)
        if any(is_axel(c) for c in legs):
            ok("Axel type jump present.")
        else:
            err("Axel type jump required.")
    elif req_axel.get("code"):
        code = req_axel["code"]
        axels = [c for c in solo_jumps if is_axel(c)]
        if any(strip_signs(c) == code for c in axels):
            ok(f"Required {code} present.")
        elif axels:
            err(f"Axel present ({axels}) but profile requires exactly {code}.")
        else:
            err(f"Required {code} missing.")

    solo_non_axel = jp.get("soloNonAxel")
    if solo_non_axel:
        min_n = solo_non_axel.get("min", 1)
        non_axel = [c for c in solo_jumps if not is_axel(c)]
        if len(non_axel) >= min_n:
            ok(f"Solo non-Axel jump present ({non_axel}).")
        else:
            err(f"Need at least {min_n} solo non-Axel jump(s).")

    combo_spec = jp.get("combination")
    if combo_spec and "count" in combo_spec:
        from compliance_jump_combo import evaluate_jump_combination

        structured = any(
            combo_spec.get(k)
            for k in ("legs", "patterns", "secondJump", "forbidRepeatOf", "forbidTypes")
        )
        if structured:
            for status, msg in evaluate_jump_combination(doc, profile):
                if status == "PASS":
                    ok(msg)
                elif status == "WARN":
                    findings.append(("WARN", msg))
                else:
                    err(msg)
        else:
            combos = [
                e["element"]["code"]
                for e in els
                if e["element"]["type"] == "jump_combo"
            ]
            need = combo_spec["count"]
            if len(combos) == need:
                ok(f"{len(combos)} combination(s) ({combos}).")
            else:
                err(f"{len(combos)} combination(s); profile requires {need}.")

    if jp.get("layout"):
        from compliance_jump_layout import evaluate_jump_layout

        for status, msg in evaluate_jump_layout(doc, profile):
            if status == "PASS":
                ok(msg)
            elif status == "WARN":
                findings.append(("WARN", msg))
            else:
                err(msg)

    from compliance_jump_layout import evaluate_euler_sp_combo

    for status, msg in evaluate_euler_sp_combo(doc, profile):
        if status == "FAIL":
            err(msg)

    if jp.get("sequence"):
        from compliance_jump_sequence import evaluate_jump_sequence

        for status, msg in evaluate_jump_sequence(doc, profile):
            if status == "PASS":
                ok(msg)
            elif status == "WARN":
                findings.append(("WARN", msg))
            else:
                err(msg)

    if jp.get("repeatCaps"):
        from compliance_jump_repeat_caps import evaluate_jump_repeat_caps

        for status, msg in evaluate_jump_repeat_caps(doc, profile):
            if status == "PASS":
                ok(msg)
            elif status == "WARN":
                findings.append(("WARN", msg))
            else:
                err(msg)

    sp = profile.get("spins", {})
    spin_codes = _spin_codes(els)
    if "count" in sp:
        if len(spin_codes) == sp["count"]:
            ok(f"{len(spin_codes)} spins (need {sp['count']}).")
        else:
            err(f"{len(spin_codes)} spins; profile requires {sp['count']}.")

    if sp.get("distinctAbbrev", False):
        abbrevs = [abbrev_spin(c) for c in spin_codes]
        if len(set(abbrevs)) == len(abbrevs):
            ok(f"Spins are distinct types ({abbrevs}).")
        else:
            err(f"Spins not all distinct: {abbrevs}.")

    for req in sp.get("requirements", []):
        matcher = req.get("match")
        if not matcher:
            continue
        label = req.get("must") or req.get("id", "spin requirement")
        if _match_spin_codes(spin_codes, matcher):
            ok(f"{label} present.")
        else:
            err(f"{label} required but missing.")

    step_spec = profile.get("sequences", {}).get("stepSequence", {})
    if step_spec and step_spec.get("requiredTurnPresets"):
        from compliance_step_sequence import evaluate_step_sequence_requirements

        for status, msg in evaluate_step_sequence_requirements(doc, profile):
            if status == "PASS":
                ok(msg)
            elif status == "WARN":
                findings.append(("WARN", msg))
            else:
                err(msg)
    elif step_spec and step_spec.get("count", 0) > 0:
        need = step_spec["count"]
        steps = [e["element"]["code"] for e in els if e["element"]["type"] == "step_sequence"]
        if len(steps) >= need:
            ok(f"Step sequence present ({steps}).")
        else:
            err(f"Step sequence missing (need {need}).")

    choreo_spec = profile.get("sequences", {}).get("choreoSequence", {})
    if choreo_spec and choreo_spec.get("count", 0) > 0:
        need = choreo_spec["count"]
        cq = [e["element"]["code"] for e in els if e["element"]["type"] == "choreo_sequence"]
        if len(cq) >= need:
            ok(f"Choreographic sequence present ({cq}).")
        else:
            err(f"Choreographic sequence missing (need {need}).")

    if profile.get("notPermitted", {}).get("choreoSequence"):
        cq = [e for e in els if e["element"]["type"] == "choreo_sequence"]
        if cq:
            err(
                f"Choreographic sequence present ({[e['element']['code'] for e in cq]}) "
                "— NOT permitted in SP (free skate element)."
            )
        else:
            ok("No choreographic sequence (correct for SP).")

    el_spec = profile.get("elements", {})
    if "passes" in el_spec:
        need = el_spec["passes"]
        if len(els) == need:
            ok(f"{len(els)} scored elements (need {need}).")
        else:
            err(f"{len(els)} scored elements; profile requires {need}.")
    for el_type, min_n in (el_spec.get("typeMins") or {}).items():
        count = sum(1 for e in els if e["element"].get("type") == el_type)
        if count >= min_n:
            ok(f"At least {min_n} {el_type} ({count}).")
        else:
            err(f"Need at least {min_n} {el_type}; found {count}.")

    overlay = (doc.get("ruleset") or {}).get("overlay")
    if overlay:
        findings.extend(check_overlay(doc, overlay))

    from age_eligibility import evaluate_age_eligibility

    for status, msg in evaluate_age_eligibility(doc, profile, athlete):
        if status == "PASS":
            ok(msg)
        elif status == "WARN":
            findings.append(("WARN", msg))
        else:
            err(msg)

    return findings


def check_overlay(doc: dict[str, Any], overlay: dict[str, Any]) -> list[tuple[str, str]]:
    from custom_profile import evaluate_custom_profile

    return evaluate_custom_profile(doc, overlay)


def is_compliant(findings: list[tuple[str, str]]) -> bool:
    return not any(status == "FAIL" for status, _ in findings)
