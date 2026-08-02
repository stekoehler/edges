"""Program score forecast — planned TES (BV + GOE) + PCS → TSS."""

from __future__ import annotations

from typing import Any, TypedDict

from age_groups import PcsSource, resolve_pcs_baseline
from score_engine import element_value

DEFAULT_PLANNED_GOE = 0.0
GOE_FACTOR_JUMP = 0.5
GOE_FACTOR_SPIN_SEQ = 0.35


class ElementScoreLine(TypedDict):
    eventId: str
    code: str
    elementType: str | None
    baseValue: float
    plannedGoe: float
    goePoints: float
    total: float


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


def element_score_line(event: dict[str, Any], doc: dict[str, Any]) -> ElementScoreLine | None:
    if event.get("kind") != "element" or not event.get("element"):
        return None
    el = event["element"]
    code = el["code"]
    # Catalogue-first: plannedBaseValue is only a fallback for uncatalogued/custom codes.
    # A stale plannedBaseValue must never shadow a fresh catalogue value (e.g. after a jump
    # combo is extended, the code changes but an old cached BV can linger on the element).
    base = element_value(code, doc)
    if base is None:
        base = el.get("plannedBaseValue")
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
