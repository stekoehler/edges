"""Program score forecast — planned TES (BV + GOE) + PCS → TSS."""

from __future__ import annotations

from typing import Any, TypedDict

from age_groups import PcsSource, resolve_pcs_baseline, segment_factor_for_program
from data_loader import load_profile_for_document
from jump_credits import credited_base_value, jump_credits
from scoring import round_points
from score_engine import element_value, goe_points as goe_points_for

DEFAULT_PLANNED_GOE = 0.0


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


def element_score_line(
    event: dict[str, Any],
    doc: dict[str, Any],
    credit: tuple[float, float] | None = None,
) -> ElementScoreLine | None:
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
    goe_points = goe_points_for(code, planned_goe, base, doc)
    # Neither factor touches GOE (Rule 353 1.h)iii; Comm 2786 remark 5).
    base = credited_base_value(base, credit)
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
    try:
        profile = load_profile_for_document(doc)
    except (KeyError, ValueError):
        profile = None  # custom or missing ruleset: plain table values
    credits = jump_credits(doc, profile)
    lines: list[ElementScoreLine] = []
    for event in sorted(
        [e for e in doc.get("events", []) if e.get("kind") == "element" and e.get("element")],
        key=lambda e: e.get("time", {}).get("startSec", 0),
    ):
        line = element_score_line(event, doc, credits.get(event["id"]))
        if line:
            lines.append(line)

    tes = round(sum(line["total"] for line in lines), 2)
    pcs_components, pcs_source = resolve_pcs_baseline(
        athlete, doc.get("segment"), segment_factor_for_program(doc)
    )
    # Rule 353 1.m): each component is factored and rounded before they are added.
    pcs = round_points(
        sum(
            round_points(pcs_components[key] * pcs_components["segmentFactor"])
            for key in ("composition", "presentation", "skatingSkills")
        )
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
