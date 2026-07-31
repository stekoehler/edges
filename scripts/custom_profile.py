#!/usr/bin/env python3
"""WP-G7 R0 — custom profile v2 rule evaluation (Python)."""

from __future__ import annotations

from typing import Any

from compliance import parse_spin_code, spin_code_has_features
from placement_physics import parse_single_jump


def _ok(msg: str) -> tuple[str, str]:
    return ("PASS", msg)


def _err(msg: str) -> tuple[str, str]:
    return ("FAIL", msg)


def _strip_signs(code: str) -> str:
    for s in ("<<", "<", "e", "!", "q"):
        code = code.replace(s, "")
    return code


def _scored_elements(doc: dict[str, Any]) -> list[dict[str, Any]]:
    return [e for e in doc["events"] if e["kind"] == "element" and e.get("element")]


def _solo_jump_codes(doc: dict[str, Any]) -> list[str]:
    return [e["element"]["code"] for e in _scored_elements(doc) if e["element"].get("type") == "jump"]


def _jump_pass_elements(doc: dict[str, Any]) -> list[dict[str, Any]]:
    jump_types = {"jump", "jump_combo", "jump_sequence"}
    return [e for e in _scored_elements(doc) if e["element"].get("type") in jump_types]


def migrate_v1_constraints(constraints: list[dict[str, Any]]) -> list[dict[str, Any]]:
    rules: list[dict[str, Any]] = []
    for index, constraint in enumerate(constraints):
        kind = constraint.get("kind")
        if kind == "spin.noFeatures":
            rules.append(
                {
                    "id": f"migrated-spin.noFeatures-{index}",
                    "effect": "forbid",
                    "scope": "spin.features",
                    "message": constraint.get("message"),
                }
            )
        elif kind == "element.forbiddenTypes":
            rules.append(
                {
                    "id": f"migrated-element.forbiddenTypes-{index}",
                    "effect": "forbid",
                    "scope": "element.type",
                    "target": {"types": list(constraint.get("types") or [])},
                    "message": constraint.get("message"),
                }
            )
        elif kind == "jump.maxRevolution":
            rules.append(
                {
                    "id": f"migrated-jump.maxRevolution-{index}",
                    "effect": "max",
                    "scope": "jump.rotation",
                    "value": int(constraint.get("max") or 0),
                    "message": constraint.get("message"),
                }
            )
        else:
            raise ValueError(f"Unknown constraint kind: {kind!r}")
    return rules


def effective_rules(overlay: dict[str, Any]) -> list[dict[str, Any]]:
    if overlay.get("schemaVersion") == 2 and overlay.get("rules"):
        return list(overlay["rules"])
    if overlay.get("rules"):
        return list(overlay["rules"])
    if overlay.get("constraints"):
        return migrate_v1_constraints(overlay["constraints"])
    return []


def _legs_exceeding_rotation(code: str, max_allowed: int) -> list[tuple[str, int]]:
    violations: list[tuple[str, int]] = []
    for segment in code.split("+"):
        leg = segment.strip()
        parsed = parse_single_jump(leg)
        if parsed and parsed[0] > max_allowed:
            violations.append((leg, parsed[0]))
    return violations


def _evaluate_jump_axel(doc: dict[str, Any], rule: dict[str, Any]) -> list[tuple[str, str]]:
    target = rule.get("target") or {}
    required = target.get("axelCode") or "2A"
    label = rule.get("message") or f"Must have exactly {required}"
    count = sum(1 for c in _solo_jump_codes(doc) if _strip_signs(c) == required)
    expected = int(rule.get("value") or 1)
    effect = rule.get("effect")
    if effect in ("exact", "require"):
        if count == expected:
            return [_ok(f"{label} — {count} present.")]
        if count == 0:
            return [_err(f"{label} — {required} missing.")]
        return [_err(f"{label} — found {count}, need exactly {expected}.")]
    return [_err(f"jump.axel does not support effect {effect!r}.")]


def _evaluate_jump_rotation(doc: dict[str, Any], rule: dict[str, Any]) -> list[tuple[str, str]]:
    max_allowed = int(rule.get("value") or 3)
    label = rule.get("message") or f"Maximum {max_allowed} rotations per jump leg"
    jumps = [e for e in _jump_pass_elements(doc) if e["element"].get("type") == "jump"]
    findings: list[tuple[str, str]] = []
    violating: list[tuple[str, str, int]] = []
    for event in jumps:
        code = event["element"]["code"]
        for leg, rev in _legs_exceeding_rotation(code, max_allowed):
            violating.append((code, leg, rev))
    if not violating:
        return [_ok(f"{label} — all jumps comply.")]
    for code, leg, rev in violating:
        findings.append(_err(f"{label} — {code} includes {rev} rev ({leg})."))
    return findings


def _legs_outside_allowlist(code: str, allowed: set[str]) -> list[str]:
    legs = [seg.strip() for seg in code.split("+") if seg.strip()] if "+" in code else [code]
    return [leg for leg in legs if leg not in allowed]


def _legs_matching_blocklist(code: str, blocked: set[str]) -> list[str]:
    hits: list[str] = []
    if code in blocked:
        hits.append(code)
    for segment in code.split("+"):
        leg = segment.strip()
        if leg in blocked:
            hits.append(leg)
    return list(dict.fromkeys(hits))


def _evaluate_jump_code(doc: dict[str, Any], rule: dict[str, Any]) -> list[tuple[str, str]]:
    target = rule.get("target") or {}
    codes = list(target.get("codes") or [])
    if not codes:
        return [_err("jump.code rule requires target.codes.")]
    effect = rule.get("effect")

    if effect == "require":
        label = rule.get("message") or f"Mandatory jumps: {', '.join(codes)}"
        present = {_strip_signs(c) for c in _solo_jump_codes(doc)}
        missing = [c for c in codes if c not in present]
        if not missing:
            return [_ok(f"{label} — all present.")]
        return [_err(f"{label} — {c} missing.") for c in missing]

    list_mode = target.get("listMode") or "block"
    label = rule.get("message") or (
        f"Only permitted jumps: {', '.join(codes)}"
        if list_mode == "allow"
        else f"Forbidden jump codes: {', '.join(codes)}"
    )
    jumps = _jump_pass_elements(doc)
    findings: list[tuple[str, str]] = []

    if list_mode == "allow":
        allowed = set(codes)
        for event in jumps:
            code = event["element"]["code"]
            for leg in _legs_outside_allowlist(code, allowed):
                findings.append(_err(f"{label} — {code} includes {leg}."))
        if not findings:
            return [_ok(f"{label} — all jumps comply.")]
        return findings

    blocked = set(codes)
    hits: list[tuple[str, str]] = []
    for event in jumps:
        code = event["element"]["code"]
        for leg in _legs_matching_blocklist(code, blocked):
            hits.append((code, leg))
    if not hits:
        return [_ok(f"{label} — none present.")]
    for code, leg in hits:
        findings.append(_err(f"{label} — {code} includes {leg}."))
    return findings


ALL_SPIN_FEATURES = ("flyIn", "changeFoot", "combo")


def _spin_codes(elements: list[dict[str, Any]]) -> list[str]:
    return [e["element"]["code"] for e in elements if e["element"].get("type") == "spin"]


def _spin_has_feature(parsed: dict[str, Any], feature: str) -> bool:
    if feature == "flyIn":
        return bool(parsed["flyIn"])
    if feature == "changeFoot":
        return bool(parsed["changeFoot"])
    return parsed["type"] == "CoSp"


def _feature_label(feature: str) -> str:
    if feature == "flyIn":
        return "fly-in"
    if feature == "changeFoot":
        return "change of foot"
    return "combination spin"


def _when_label(when: dict[str, Any] | None) -> str:
    if when and when.get("changeFoot"):
        return " on change-of-foot spin"
    if when and when.get("flyIn"):
        return " on fly-in spin"
    return ""


def _matches_when(parsed: dict[str, Any], when: dict[str, Any] | None) -> bool:
    if not when:
        return True
    if "flyIn" in when and when["flyIn"] != parsed["flyIn"]:
        return False
    if "changeFoot" in when and when["changeFoot"] != parsed["changeFoot"]:
        return False
    return True


def _spin_base_key(code: str) -> str | None:
    parsed = parse_spin_code(code)
    if not parsed:
        return None
    return f"{parsed['type']}{parsed['level']}"


def _evaluate_spin_features(doc: dict[str, Any], rule: dict[str, Any]) -> list[tuple[str, str]]:
    label = rule.get("message") or "Spin feature rule"
    target = rule.get("target") or {}
    features = list(target.get("features") or ALL_SPIN_FEATURES)
    when = target.get("when")
    effect = rule.get("effect")
    parsed_spins: list[tuple[str, dict[str, Any]]] = []
    for code in _spin_codes(_scored_elements(doc)):
        parsed = parse_spin_code(code)
        if parsed:
            parsed_spins.append((code, parsed))

    if effect == "require":
        findings: list[tuple[str, str]] = []
        for feature in features:
            has_match = any(
                _matches_when(parsed, when) and _spin_has_feature(parsed, feature)
                for _, parsed in parsed_spins
            )
            if has_match:
                findings.append(_ok(f"{label} — {_feature_label(feature)} present."))
            else:
                findings.append(_err(f"{label} — {_feature_label(feature)} required but missing."))
        return findings or [_ok(f"{label} — satisfied.")]

    if effect == "forbid":
        violations: list[str] = []
        for code, parsed in parsed_spins:
            if not _matches_when(parsed, when):
                continue
            for feature in features:
                if _spin_has_feature(parsed, feature):
                    violations.append(f"{code} ({_feature_label(feature)}{_when_label(when)})")
        if not violations:
            return [_ok(f"{label} — all spins comply.")]
        return [_err(f"{label} — {detail}.") for detail in violations]

    return [_err(f"spin.features does not support effect {effect!r}.")]


def _evaluate_spin_code(doc: dict[str, Any], rule: dict[str, Any]) -> list[tuple[str, str]]:
    target = rule.get("target") or {}
    blocked = set(target.get("codes") or [])
    if not blocked:
        return [_err("spin.code rule requires target.codes.")]
    label = rule.get("message") or f"Blocked spins: {', '.join(sorted(blocked))}"
    violations: list[str] = []
    for code in _spin_codes(_scored_elements(doc)):
        key = _spin_base_key(code)
        if key and key in blocked:
            violations.append(code)
    if not violations:
        return [_ok(f"{label} — none present.")]
    return [_err(f"{label} — {code} is blocked.") for code in violations]


def _evaluate_element_type(doc: dict[str, Any], rule: dict[str, Any]) -> list[tuple[str, str]]:
    target = rule.get("target") or {}
    types = list(target.get("types") or [])
    if not types:
        return [_err("element.type rule requires target.types.")]
    forbidden = set(types)
    label = rule.get("message") or f"Forbidden element types: {', '.join(types)}"
    matches = [e for e in _scored_elements(doc) if e["element"].get("type") in forbidden]
    if not matches:
        return [_ok(f"{label} — none present.")]
    findings: list[tuple[str, str]] = []
    for event in matches:
        code = event["element"]["code"]
        el_type = event["element"]["type"]
        findings.append(_err(f"{label} — {code} ({el_type})."))
    return findings


def _evaluate_duration_total(doc: dict[str, Any], rule: dict[str, Any]) -> list[tuple[str, str]]:
    target = rule.get("value")
    if target is None:
        return [_err("duration.total rule requires value (target seconds).")]
    grace = float(rule.get("graceSec") or 0)
    duration = float(doc["music"]["durationSec"])
    effect = rule.get("effect")
    m = int(target) // 60
    s = int(round(target)) % 60
    clock = f"{m}:{s:02d}"
    grace_label = f" ±{int(grace)}s" if grace else ""
    label = rule.get("message") or f"Program duration {clock}{grace_label}"

    if effect == "exact":
        if abs(duration - float(target)) <= grace:
            return [_ok(f"{label} — {duration:.1f}s within range.")]
        return [_err(f"{label} — {duration:.1f}s outside {clock}{grace_label}.")]
    if effect == "max":
        ceiling = float(target) + grace
        if duration <= ceiling:
            return [_ok(f"{label} — {duration:.1f}s at or below {ceiling:.1f}s.")]
        return [_err(f"{label} — {duration:.1f}s exceeds {ceiling:.1f}s.")]
    if effect == "min":
        floor = max(0.0, float(target) - grace)
        if duration >= floor:
            return [_ok(f"{label} — {duration:.1f}s at or above {floor:.1f}s.")]
        return [_err(f"{label} — {duration:.1f}s below {floor:.1f}s.")]
    return [_err(f"duration.total does not support effect {effect!r}.")]


def _evaluate_rule(doc: dict[str, Any], rule: dict[str, Any]) -> list[tuple[str, str]]:
    scope = rule.get("scope")
    if scope == "duration.total":
        return _evaluate_duration_total(doc, rule)
    if scope == "jump.axel":
        return _evaluate_jump_axel(doc, rule)
    if scope == "jump.rotation":
        return _evaluate_jump_rotation(doc, rule)
    if scope == "jump.code":
        return _evaluate_jump_code(doc, rule)
    if scope == "spin.features":
        return _evaluate_spin_features(doc, rule)
    if scope == "spin.code":
        return _evaluate_spin_code(doc, rule)
    if scope == "element.type":
        return _evaluate_element_type(doc, rule)
    return [_err(f"Unknown custom profile rule scope: {scope!r}.")]


def evaluate_custom_profile(doc: dict[str, Any], overlay: dict[str, Any]) -> list[tuple[str, str]]:
    rules = effective_rules(overlay)
    findings: list[tuple[str, str]] = []
    for rule in rules:
        findings.extend(_evaluate_rule(doc, rule))
    return findings
