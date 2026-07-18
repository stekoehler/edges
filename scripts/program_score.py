"""Program score forecast — planned TES (BV + GOE) + PCS → TSS."""

from __future__ import annotations

import copy
from typing import Any, Literal, TypedDict

from data_loader import load_elements_catalogue_for_document
from score_engine import element_value
from scoring import index_catalogue

DEFAULT_PLANNED_GOE = 0.0
GOE_FACTOR_JUMP = 0.5
GOE_FACTOR_SPIN_SEQ = 0.35

PCS_BY_AGE_GROUP: dict[str, dict[str, float]] = {
    "grassroots": {"composition": 2.5, "presentation": 2.25, "skatingSkills": 2.5},
    "juvenile": {"composition": 4.25, "presentation": 4.0, "skatingSkills": 4.25},
    "pre-novice": {"composition": 4.5, "presentation": 4.25, "skatingSkills": 4.5},
    "novice": {"composition": 5.25, "presentation": 5.0, "skatingSkills": 5.25},
    "intermediate": {"composition": 5.75, "presentation": 5.5, "skatingSkills": 5.75},
    "junior": {"composition": 6.75, "presentation": 6.5, "skatingSkills": 6.75},
    "senior": {"composition": 7.5, "presentation": 7.25, "skatingSkills": 7.5},
}

SEGMENT_FACTOR = {"short": 1.0, "free": 1.67, "show": 1.0}


class ElementScoreLine(TypedDict):
    eventId: str
    code: str
    elementType: str | None
    baseValue: float
    plannedGoe: float
    goePoints: float
    total: float


PcsSource = Literal["age-group", "manual", "mixed"]


class ProgramScoreForecast(TypedDict):
    tes: float
    pcs: float
    tss: float
    elements: list[ElementScoreLine]
    pcsComponents: dict[str, float]
    pcsSource: PcsSource


def goe_factor_for_element_type(element_type: str | None) -> float:
    if not element_type:
        return GOE_FACTOR_SPIN_SEQ
    if "jump" in element_type:
        return GOE_FACTOR_JUMP
    return GOE_FACTOR_SPIN_SEQ


def segment_factor_for_segment(segment: str | None) -> float:
    if not segment:
        return SEGMENT_FACTOR["short"]
    return SEGMENT_FACTOR.get(segment, SEGMENT_FACTOR["short"])


def resolve_pcs_baseline(
    athlete: dict[str, Any] | None,
    segment: str | None,
) -> tuple[dict[str, float], PcsSource]:
    age = (athlete or {}).get("ageGroup") or "junior"
    age_defaults = PCS_BY_AGE_GROUP.get(age, PCS_BY_AGE_GROUP["junior"])
    manual = (athlete or {}).get("pcsBaseline") or {}

    fields = ("composition", "presentation", "skatingSkills")
    manual_count = 0
    components: dict[str, float] = {}
    for key in fields:
        val = manual.get(key)
        if val is not None:
            components[key] = float(val)
            manual_count += 1
        else:
            components[key] = age_defaults[key]

    source: PcsSource = "age-group"
    if manual_count == len(fields):
        source = "manual"
    elif manual_count > 0:
        source = "mixed"

    factor = manual.get("segmentFactor")
    if factor is None:
        factor = segment_factor_for_segment(segment)
    else:
        source = "mixed" if source == "age-group" else source
    components["segmentFactor"] = float(factor)
    return components, source


def element_score_line(event: dict[str, Any], doc: dict[str, Any]) -> ElementScoreLine | None:
    if event.get("kind") != "element" or not event.get("element"):
        return None
    el = event["element"]
    code = el["code"]
    base = el.get("plannedBaseValue")
    if base is None:
        base = element_value(code, doc)
    base = float(base or 0)
    planned_goe = float(el.get("plannedGOE", DEFAULT_PLANNED_GOE))
    factor = goe_factor_for_element_type(el.get("type"))
    goe_points = round(base * factor * planned_goe, 2)
    total = round(base + goe_points, 2)
    return {
        "eventId": event["id"],
        "code": code,
        "elementType": el.get("type"),
        "baseValue": base,
        "plannedGoe": planned_goe,
        "goePoints": goe_points,
        "total": total,
    }


def score_program(
    doc: dict[str, Any],
    athlete: dict[str, Any] | None = None,
) -> ProgramScoreForecast:
    lines: list[ElementScoreLine] = []
    for event in sorted(
        [e for e in doc.get("events", []) if e.get("kind") == "element" and e.get("element")],
        key=lambda e: e.get("time", {}).get("startSec", 0),
    ):
        line = element_score_line(event, doc)
        if line:
            lines.append(line)

    tes = round(sum(line["total"] for line in lines), 2)
    pcs_components, pcs_source = resolve_pcs_baseline(athlete, doc.get("segment"))
    pcs = round(
        (
            pcs_components["composition"]
            + pcs_components["presentation"]
            + pcs_components["skatingSkills"]
        )
        * pcs_components["segmentFactor"],
        2,
    )
    tss = round(tes + pcs, 2)
    return {
        "tes": tes,
        "pcs": pcs,
        "tss": tss,
        "elements": lines,
        "pcsComponents": pcs_components,
        "pcsSource": pcs_source,
    }
