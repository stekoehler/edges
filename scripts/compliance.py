"""Compliance engine — rules live in profile data; this module has no hardcoded requirements."""

from __future__ import annotations

import re
from typing import Any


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


def check(doc: dict[str, Any], profile: dict[str, Any]) -> list[tuple[str, str]]:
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
        all_jump_codes = [e["element"]["code"] for e in jump_passes]
        if any(is_axel(c) for c in all_jump_codes):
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
        combos = [
            e["element"]["code"]
            for e in els
            if e["element"]["type"] in ("jump_combo", "jump_sequence")
        ]
        need = combo_spec["count"]
        if len(combos) == need:
            ok(f"{len(combos)} combination/sequence ({combos}).")
        else:
            err(f"{len(combos)} combination(s); profile requires {need}.")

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
    if step_spec and step_spec.get("count", 0) > 0:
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

    return findings


def check_overlay(doc: dict[str, Any], overlay: dict[str, Any]) -> list[tuple[str, str]]:
    findings: list[tuple[str, str]] = []

    def ok(msg: str) -> None:
        findings.append(("PASS", msg))

    def err(msg: str) -> None:
        findings.append(("FAIL", msg))

    els = [e for e in doc["events"] if e["kind"] == "element" and e.get("element")]

    for constraint in overlay.get("constraints") or []:
        kind = constraint.get("kind")
        if kind == "spin.noFeatures":
            label = constraint.get("message") or "No spin features allowed"
            spin_codes = [
                e["element"]["code"] for e in els if e["element"].get("type") == "spin"
            ]
            violating = [c for c in spin_codes if spin_code_has_features(c)]
            if not violating:
                ok(f"{label} — all spins comply.")
            else:
                for code in violating:
                    err(f"{label} — {code} uses spin features.")
        elif kind == "element.forbiddenTypes":
            forbidden = set(constraint.get("types") or [])
            label = constraint.get("message") or f"Forbidden element types: {sorted(forbidden)}"
            matches = [e for e in els if e["element"].get("type") in forbidden]
            if not matches:
                ok(f"{label} — none present.")
            else:
                for event in matches:
                    code = event["element"]["code"]
                    el_type = event["element"]["type"]
                    err(f"{label} — {code} ({el_type}).")
        elif kind == "jump.maxRevolution":
            from placement_physics import parse_single_jump

            cap = int(constraint.get("max") or 0)
            label = constraint.get("message") or f"Maximum {cap} rotations per jump leg"
            jumps = [e for e in els if e["element"].get("type") == "jump"]
            violating: list[tuple[str, str, int]] = []
            for event in jumps:
                code = event["element"]["code"]
                for segment in code.split("+"):
                    leg = segment.strip()
                    parsed = parse_single_jump(leg)
                    if parsed and parsed[0] > cap:
                        violating.append((code, leg, parsed[0]))
            if not violating:
                ok(f"{label} — all jumps comply.")
            else:
                for code, leg, rev in violating:
                    err(f"{label} — {code} includes {rev} rev ({leg}).")
        else:
            err(f"Unknown overlay constraint kind: {kind!r}.")

    return findings


def is_compliant(findings: list[tuple[str, str]]) -> bool:
    return not any(status == "FAIL" for status, _ in findings)
