"""Per-slot optimizer proposals — read-only; coach applies via existing edit path."""

from __future__ import annotations

import copy
import json
from typing import Any, Literal, TypedDict

from compliance import check
from data_loader import load_profile_for_document, load_turns_catalogue
from ev_model import element_ev, roster_entry_for_code
from governance import require_personalization
from paths import FIXTURES
from placement_physics import combo_internal_legs_valid
from step_sequence import assess_stsq_level

EstimateConfidence = Literal[
    "assumption", "single-sample", "multi-sample", "multi-sample-stale"
]
EvTier = Literal["outcome-distribution", "land-rate", "base-only"]
PhysicsSeverity = Literal["info", "warn", "block"]


class TurnSwapAction(TypedDict):
    turnEventId: str
    fromCode: str
    toCode: str


class SlotProposal(TypedDict, total=False):
    code: str
    absoluteEv: float
    deltaEv: float
    confidence: EstimateConfidence
    evTier: EvTier
    compliant: bool
    complianceNote: str
    complianceDeferred: bool
    physicsSeverity: PhysicsSeverity
    physicsMessage: str
    turnSwap: TurnSwapAction
    derivedCode: str
    detail: str


def _enabled_codes(pool: list[dict[str, Any]]) -> list[str]:
    return [e["code"] for e in pool if e.get("enabled", True) is not False]


def _explicit_single_jumps(pool: list[dict[str, Any]]) -> list[str]:
    return [
        e["code"]
        for e in pool
        if e.get("enabled", True) is not False and "+" not in e["code"]
    ]


def _combos_from_singles(singles: list[str]) -> list[str]:
    out: set[str] = set()
    for a in singles:
        for b in singles:
            combo = f"{a}+{b}"
            if combo_internal_legs_valid(combo):
                out.add(combo)
    return sorted(out)


def _unique_ordered(codes: list[str], current: str | None = None) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    if current and current not in seen:
        seen.add(current)
        out.append(current)
    for code in codes:
        if code in seen:
            continue
        seen.add(code)
        out.append(code)
    return out


def _turn_code(event: dict[str, Any]) -> str:
    el = event.get("element") or {}
    return str(el.get("code") or event.get("label") or "")


def _is_compileable_turn(event: dict[str, Any]) -> bool:
    return event.get("kind") in ("step", "transition") and bool(_turn_code(event))


def _turn_codes_catalogue() -> list[str]:
    cat = load_turns_catalogue()
    return [t["code"] for t in cat.get("turns", [])] + [s["code"] for s in cat.get("steps", [])]


def _child_turns(events: list[dict[str, Any]], seq_id: str) -> list[dict[str, Any]]:
    kids = [
        e
        for e in events
        if e.get("stepSequenceRef") == seq_id and _is_compileable_turn(e)
    ]
    return sorted(kids, key=lambda e: e.get("time", {}).get("startSec", 0))


def _is_compiled_step_sequence(event: dict[str, Any], events: list[dict[str, Any]]) -> bool:
    el = event.get("element") or {}
    return el.get("type") == "step_sequence" and len(_child_turns(events, event["id"])) > 0


def _seq_prefix(code: str) -> str:
    if code.startswith("ChSq"):
        return "ChSq"
    if code.startswith("Cho"):
        return "Cho"
    return "StSq"


def _turn_notation(event: dict[str, Any], code_override: str | None = None) -> tuple[str, str, str, str]:
    code = code_override or _turn_code(event)
    state = event.get("entry") or event.get("exit") or {}
    facing = state.get("facing", 0)
    direction = "CCW" if facing >= 0 else "CW"
    return (code, state.get("foot", "L"), state.get("edge", "FO"), direction)


def _patch_container_from_children(doc: dict[str, Any], container_id: str) -> dict[str, Any]:
    events = doc.get("events", [])
    container = next((e for e in events if e.get("id") == container_id), None)
    if not container:
        return doc
    children = _child_turns(events, container_id)
    prefix = _seq_prefix((container.get("element") or {}).get("code") or "StSq")
    if not children:
        code = f"{prefix}B"
    else:
        notations = [_turn_notation(c) for c in children]
        code = assess_stsq_level(notations, seq_prefix=prefix).code
    cloned = copy.deepcopy(doc)
    for e in cloned.get("events", []):
        if e.get("id") == container_id and e.get("element"):
            e["element"]["code"] = code
    return cloned


def _simulate_turn_swap(doc: dict[str, Any], turn_id: str, to_code: str) -> dict[str, Any]:
    cloned = copy.deepcopy(doc)
    turn: dict[str, Any] | None = None
    for e in cloned.get("events", []):
        if e.get("id") != turn_id:
            continue
        turn = e
        if e.get("element"):
            e["element"]["code"] = to_code
        else:
            e["element"] = {"code": to_code, "type": "step_turn"}
        e["label"] = to_code
    if not turn or not turn.get("stepSequenceRef"):
        return cloned
    return _patch_container_from_children(cloned, turn["stepSequenceRef"])


def _derived_container_ev(
    doc: dict[str, Any], athlete: dict[str, Any], container_id: str
) -> tuple[str, float, EstimateConfidence, EvTier]:
    container = next((e for e in doc.get("events", []) if e.get("id") == container_id), None)
    code = (container.get("element") or {}).get("code") if container else "StSqB"
    entry = roster_entry_for_code(athlete, code)
    ev, confidence, ev_tier = element_ev(code, entry, doc, athlete)
    return code, ev, confidence, ev_tier


def _candidates_for_event(athlete: dict[str, Any], event: dict[str, Any]) -> list[str]:
    roster = athlete.get("roster") or {}
    el = event.get("element") or {}
    t = el.get("type") or ""
    current = el.get("code")
    singles = _explicit_single_jumps(roster.get("jumps") or [])

    if t in ("jump_combo", "jump_sequence"):
        return _unique_ordered(_combos_from_singles(singles) + singles, current)
    if "jump" in t:
        return _unique_ordered(singles, current)
    if t == "spin":
        return _unique_ordered(_enabled_codes(roster.get("spins") or []), current)
    if t == "step_sequence":
        return _unique_ordered(_enabled_codes(roster.get("steps") or []), current)
    if _is_compileable_turn(event):
        return _unique_ordered(_turn_codes_catalogue(), current)
    if "step" in t:
        return _unique_ordered(_enabled_codes(roster.get("steps") or []), current)
    return _unique_ordered(
        singles
        + _enabled_codes(roster.get("spins") or [])
        + _enabled_codes(roster.get("steps") or []),
        current,
    )


def _prior_event(doc: dict[str, Any], start_sec: float) -> dict[str, Any] | None:
    elements = sorted(
        [e for e in doc.get("events", []) if e.get("kind") == "element"],
        key=lambda e: e.get("time", {}).get("startSec", 0),
    )
    prior = None
    for e in elements:
        if e.get("time", {}).get("startSec", 0) < start_sec - 0.05:
            prior = e
        else:
            break
    return prior


def _physics_hint(
    prior: dict[str, Any] | None, code: str, element_type: str
) -> tuple[PhysicsSeverity | None, str | None]:
    """Physics hints are computed in TypeScript runtime; Python proposals omit them."""
    _ = (prior, code, element_type)
    return None, None


def _event_is_placed(event: dict[str, Any]) -> bool:
    exit_pos = (event.get("exit") or {}).get("pos")
    entry_pos = (event.get("entry") or {}).get("pos")
    return exit_pos is not None or entry_pos is not None


def _program_elements_placement_complete(doc: dict[str, Any]) -> bool:
    elements = [
        e for e in doc.get("events", []) if e.get("kind") == "element" and e.get("element")
    ]
    if not elements:
        return False
    return all(_event_is_placed(e) for e in elements)


def _fail_messages(findings: list[tuple[str, str]]) -> set[str]:
    return {msg for status, msg in findings if status == "FAIL"}


def check_swap_compliance(
    doc: dict[str, Any],
    profile: dict[str, Any],
    event_id: str,
    candidate_code: str,
) -> tuple[bool, str | None, bool]:
    if not _program_elements_placement_complete(doc):
        return True, None, True

    cloned = copy.deepcopy(doc)
    target = None
    for e in cloned.get("events", []):
        if e.get("id") == event_id:
            target = e
            break
    if not target or not target.get("element"):
        return False, "Event not found", False

    baseline_fails = _fail_messages(check(cloned, profile))
    target["element"]["code"] = candidate_code
    findings = check(cloned, profile)
    new_fails = [msg for status, msg in findings if status == "FAIL" and msg not in baseline_fails]
    if not new_fails:
        return True, None, False
    return False, new_fails[0], False


def _check_turn_swap_compliance(
    doc: dict[str, Any],
    profile: dict[str, Any],
    turn_id: str,
    to_code: str,
) -> tuple[bool, str | None, bool]:
    if not _program_elements_placement_complete(doc):
        return True, None, True
    baseline_fails = _fail_messages(check(doc, profile))
    swapped = _simulate_turn_swap(doc, turn_id, to_code)
    new_fails = [
        msg for status, msg in check(swapped, profile) if status == "FAIL" and msg not in baseline_fails
    ]
    if not new_fails:
        return True, None, False
    return False, new_fails[0], False


def _build_turn_swap_proposal(
    doc: dict[str, Any],
    athlete: dict[str, Any],
    profile: dict[str, Any],
    container_id: str,
    turn: dict[str, Any],
    turn_index: int,
    to_code: str,
    current_ev: float,
) -> SlotProposal:
    from_code = _turn_code(turn)
    swapped = _simulate_turn_swap(doc, turn["id"], to_code)
    derived_code, abs_ev, confidence, ev_tier = _derived_container_ev(swapped, athlete, container_id)
    compliant, note, deferred = _check_turn_swap_compliance(doc, profile, turn["id"], to_code)
    row: SlotProposal = {
        "code": derived_code,
        "derivedCode": derived_code,
        "detail": f"turn {turn_index + 1}: {from_code}→{to_code}",
        "absoluteEv": round(abs_ev, 2),
        "deltaEv": round(abs_ev - current_ev, 2),
        "confidence": confidence,
        "evTier": ev_tier,
        "compliant": compliant,
        "turnSwap": {
            "turnEventId": turn["id"],
            "fromCode": from_code,
            "toCode": to_code,
        },
    }
    if deferred:
        row["complianceDeferred"] = True
    if note:
        row["complianceNote"] = note
    return row


def _propose_turn_alternatives(
    doc: dict[str, Any],
    athlete: dict[str, Any],
    profile: dict[str, Any],
    turn: dict[str, Any],
) -> list[SlotProposal]:
    container_id = turn.get("stepSequenceRef")
    if not container_id:
        return []
    children = _child_turns(doc.get("events", []), container_id)
    turn_index = next((i for i, c in enumerate(children) if c.get("id") == turn.get("id")), -1)
    if turn_index < 0:
        return []
    _, current_ev, _, _ = _derived_container_ev(doc, athlete, container_id)
    from_code = _turn_code(turn)
    proposals: list[SlotProposal] = []
    for to_code in _turn_codes_catalogue():
        if to_code == from_code:
            continue
        proposals.append(
            _build_turn_swap_proposal(
                doc, athlete, profile, container_id, turn, turn_index, to_code, current_ev
            )
        )
    seen: set[str] = set()
    deduped: list[SlotProposal] = []
    for row in proposals:
        key = f"{row['turnSwap']['turnEventId']}:{row['turnSwap']['toCode']}"
        if key in seen:
            continue
        seen.add(key)
        deduped.append(row)
    deduped.sort(key=lambda p: (-p["deltaEv"], -p["absoluteEv"]))
    return deduped


def _propose_compiled_step_sequence_alternatives(
    doc: dict[str, Any],
    athlete: dict[str, Any],
    profile: dict[str, Any],
    container_id: str,
) -> list[SlotProposal]:
    children = _child_turns(doc.get("events", []), container_id)
    if len(children) < 2:
        return []
    _, current_ev, _, _ = _derived_container_ev(doc, athlete, container_id)
    proposals: list[SlotProposal] = []
    for index, turn in enumerate(children):
        from_code = _turn_code(turn)
        for to_code in _turn_codes_catalogue():
            if to_code == from_code:
                continue
            proposals.append(
                _build_turn_swap_proposal(
                    doc, athlete, profile, container_id, turn, index, to_code, current_ev
                )
            )
    seen: set[str] = set()
    deduped: list[SlotProposal] = []
    for row in proposals:
        key = f"{row['turnSwap']['turnEventId']}:{row['turnSwap']['toCode']}"
        if key in seen:
            continue
        seen.add(key)
        deduped.append(row)
    deduped.sort(key=lambda p: (-p["deltaEv"], -p["absoluteEv"]))
    return deduped


def _propose_element_alternatives(
    doc: dict[str, Any],
    athlete: dict[str, Any],
    profile: dict[str, Any],
    target: dict[str, Any],
) -> list[SlotProposal]:
    current_code = target["element"]["code"]
    start_sec = target.get("time", {}).get("startSec", 0)
    element_type = target["element"].get("type") or ""
    prior = _prior_event(doc, start_sec)

    current_entry = roster_entry_for_code(athlete, current_code)
    current_ev, _, _ = element_ev(current_code, current_entry, doc, athlete)

    proposals: list[SlotProposal] = []
    for code in _candidates_for_event(athlete, target):
        if "+" in code and not combo_internal_legs_valid(code) and code != current_code:
            continue
        entry = roster_entry_for_code(athlete, code)
        abs_ev, confidence, ev_tier = element_ev(code, entry, doc, athlete)
        compliant, note, deferred = check_swap_compliance(doc, profile, target["id"], code)
        phys_sev, phys_msg = _physics_hint(prior, code, element_type)

        row: SlotProposal = {
            "code": code,
            "absoluteEv": round(abs_ev, 2),
            "deltaEv": round(abs_ev - current_ev, 2),
            "confidence": confidence,
            "evTier": ev_tier,
            "compliant": compliant,
        }
        if deferred:
            row["complianceDeferred"] = True
        if note:
            row["complianceNote"] = note
        if phys_sev and phys_msg:
            row["physicsSeverity"] = phys_sev
            row["physicsMessage"] = phys_msg
        proposals.append(row)

    proposals.sort(key=lambda p: (-p["deltaEv"], -p["absoluteEv"]))
    return proposals


def propose_slot_alternatives(
    doc: dict[str, Any],
    athlete: dict[str, Any],
    event_id: str,
) -> list[SlotProposal]:
    require_personalization("OPTIMIZER", athlete)
    profile = load_profile_for_document(doc)

    target = next((e for e in doc.get("events", []) if e.get("id") == event_id), None)
    if not target:
        return []

    if _is_compileable_turn(target):
        return _propose_turn_alternatives(doc, athlete, profile, target)

    if not target.get("element"):
        return []

    if _is_compiled_step_sequence(target, doc.get("events", [])):
        return _propose_compiled_step_sequence_alternatives(doc, athlete, profile, target["id"])

    return _propose_element_alternatives(doc, athlete, profile, target)


if __name__ == "__main__":
    doc = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text())
    athlete = json.loads((FIXTURES / "athlete.example.json").read_text())
    # Demo: solo jump slot e5 (3Lo)
    for row in propose_slot_alternatives(doc, athlete, "e5"):
        flag = "" if row["compliant"] else " ILLEGAL"
        print(
            f"{row['code']:<8} Δ{row['deltaEv']:+.2f}  EV{row['absoluteEv']:.2f}  "
            f"{row['confidence']}/{row['evTier']}{flag}"
        )
