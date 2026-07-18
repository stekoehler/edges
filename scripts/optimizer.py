"""Per-slot optimizer proposals — read-only; coach applies via existing edit path."""

from __future__ import annotations

import copy
import json
from typing import Any, Literal, TypedDict

from compliance import check, is_compliant
from data_loader import load_profile_for_document
from ev_model import element_ev, roster_entry_for_code
from governance import require_personalization
from paths import FIXTURES

EstimateConfidence = Literal[
    "assumption", "single-sample", "multi-sample", "multi-sample-stale"
]
EvTier = Literal["outcome-distribution", "land-rate", "base-only"]
PhysicsSeverity = Literal["info", "warn", "block"]


class SlotProposal(TypedDict, total=False):
    code: str
    absoluteEv: float
    deltaEv: float
    confidence: EstimateConfidence
    evTier: EvTier
    compliant: bool
    complianceNote: str
    physicsSeverity: PhysicsSeverity
    physicsMessage: str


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
            out.add(f"{a}+{b}")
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


def check_swap_compliance(
    doc: dict[str, Any],
    profile: dict[str, Any],
    event_id: str,
    candidate_code: str,
) -> tuple[bool, str | None]:
    cloned = copy.deepcopy(doc)
    target = None
    for e in cloned.get("events", []):
        if e.get("id") == event_id:
            target = e
            break
    if not target or not target.get("element"):
        return False, "Event not found"
    baseline = is_compliant(check(cloned, profile))
    target["element"]["code"] = candidate_code
    findings = check(cloned, profile)
    compliant = is_compliant(findings)
    if compliant:
        return True, None
    fails = [msg for status, msg in findings if status == "FAIL"]
    if baseline and not compliant:
        return False, fails[0] if fails else "Swap breaks compliance"
    if not baseline and not compliant:
        return False, fails[0] if fails else "Program not compliant"
    return False, fails[0] if fails else "Swap breaks compliance"


def propose_slot_alternatives(
    doc: dict[str, Any],
    athlete: dict[str, Any],
    event_id: str,
) -> list[SlotProposal]:
    require_personalization("OPTIMIZER", athlete)
    profile = load_profile_for_document(doc)

    target = None
    for e in doc.get("events", []):
        if e.get("id") == event_id:
            target = e
            break
    if not target or not target.get("element"):
        return []

    current_code = target["element"]["code"]
    start_sec = target.get("time", {}).get("startSec", 0)
    element_type = target["element"].get("type") or ""
    prior = _prior_event(doc, start_sec)

    current_entry = roster_entry_for_code(athlete, current_code)
    current_ev, _, _ = element_ev(current_code, current_entry, doc, athlete)

    proposals: list[SlotProposal] = []
    for code in _candidates_for_event(athlete, target):
        entry = roster_entry_for_code(athlete, code)
        abs_ev, confidence, ev_tier = element_ev(code, entry, doc, athlete)
        compliant, note = check_swap_compliance(doc, profile, event_id, code)
        phys_sev, phys_msg = _physics_hint(prior, code, element_type)

        row: SlotProposal = {
            "code": code,
            "absoluteEv": round(abs_ev, 2),
            "deltaEv": round(abs_ev - current_ev, 2),
            "confidence": confidence,
            "evTier": ev_tier,
            "compliant": compliant,
        }
        if note:
            row["complianceNote"] = note
        if phys_sev and phys_msg:
            row["physicsSeverity"] = phys_sev
            row["physicsMessage"] = phys_msg
        proposals.append(row)

    proposals.sort(key=lambda p: (-p["deltaEv"], -p["absoluteEv"]))
    return proposals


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
