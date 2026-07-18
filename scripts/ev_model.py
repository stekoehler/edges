"""Expected-value tiers for optimizer proposals — read-only, no document mutation."""

from __future__ import annotations

from typing import Any, Literal

from score_engine import element_value

EvTier = Literal["outcome-distribution", "land-rate", "base-only"]
EstimateConfidence = Literal[
    "assumption", "single-sample", "multi-sample", "multi-sample-stale"
]

CONFIDENCE_RANK: dict[str, int] = {
    "assumption": 0,
    "single-sample": 1,
    "multi-sample-stale": 2,
    "multi-sample": 3,
}

FALL_DEDUCTION_SP = 1.0


def _strip_jump_signs(code: str) -> str:
    c = code
    for s in ("<<", "<", "e", "!", "q"):
        c = c.replace(s, "")
    return c


def _estimate_fields(raw: Any) -> tuple[float, EstimateConfidence]:
    if isinstance(raw, (int, float)):
        return float(raw), "assumption"
    if isinstance(raw, dict):
        val = raw.get("value", 0.0)
        conf = raw.get("confidence", "assumption")
        if conf not in CONFIDENCE_RANK:
            conf = "assumption"
        return float(val), conf  # type: ignore[return-value]
    return 0.0, "assumption"


def _worst_confidence(confs: list[EstimateConfidence]) -> EstimateConfidence:
    if not confs:
        return "assumption"
    return min(confs, key=lambda c: CONFIDENCE_RANK.get(c, 0))  # type: ignore[arg-type]


def _outcome_values(code: str, doc: dict | None) -> dict[str, float]:
    base = _strip_jump_signs(code.split("+")[0])
    if "+" in code:
        parts = code.split("+")
        clean = element_value(code, doc)
        under = element_value("+".join(p + "<" if not p.endswith("<") else p for p in parts), doc)
        down = element_value("+".join(p + "<<" if not p.endswith("<<") else p for p in parts), doc)
        return {
            "clean": clean,
            "quarter": clean,
            "under": under,
            "downgrade": down,
            "fall": max(down, under) - FALL_DEDUCTION_SP,
        }
    v_clean = element_value(base, doc)
    v_q = element_value(base + "q", doc) if not base.endswith("q") else v_clean
    v_under = element_value(base + "<", doc)
    v_down = element_value(base + "<<", doc)
    degraded = v_down if v_down > 0 else v_under
    return {
        "clean": v_clean,
        "quarter": v_q,
        "under": v_under,
        "downgrade": v_down,
        "fall": degraded - FALL_DEDUCTION_SP,
    }


def _normalize_probs(probs: dict[str, float]) -> dict[str, float]:
    total = sum(probs.values())
    if total <= 0:
        n = len(probs) or 1
        return {k: 1.0 / n for k in probs}
    return {k: v / total for k, v in probs.items()}


def _synthesized_combo_land_rate(athlete: dict[str, Any], code: str) -> float | None:
    if "+" not in code:
        return None
    parts = [p.strip() for p in code.split("+")]
    rates: list[float] = []
    for part in parts:
        entry = roster_entry_for_code(athlete, part)
        if not entry:
            return None
        rate = entry.get("successRate", entry.get("landRate"))
        if rate is None:
            return None
        rates.append(float(rate))
    out = 1.0
    for r in rates:
        out *= r
    return out


def element_ev(
    code: str,
    roster_entry: dict[str, Any] | None,
    doc: dict | None,
    athlete: dict[str, Any] | None = None,
) -> tuple[float, EstimateConfidence, EvTier]:
    base = element_value(code, doc)

    dist = (roster_entry or {}).get("outcomeDistribution")
    if isinstance(dist, dict) and dist:
        values = _outcome_values(code, doc)
        probs: dict[str, float] = {}
        confs: list[EstimateConfidence] = []
        for key in ("clean", "quarter", "under", "downgrade", "fall"):
            raw = dist.get(key)
            if raw is None:
                continue
            p, conf = _estimate_fields(raw)
            probs[key] = p
            confs.append(conf)
        if probs:
            normed = _normalize_probs(probs)
            ev = sum(normed[k] * values.get(k, base) for k in normed)
            return round(ev, 4), _worst_confidence(confs), "outcome-distribution"

    rate = None
    if roster_entry:
        rate = roster_entry.get("successRate", roster_entry.get("landRate"))
    if rate is not None:
        return round(base * float(rate), 4), "assumption", "land-rate"

    combo_rate = _synthesized_combo_land_rate(athlete, code) if athlete else None
    if combo_rate is not None:
        return round(base * combo_rate, 4), "assumption", "land-rate"

    return round(base, 4), "assumption", "base-only"


def roster_entry_for_code(
    athlete: dict[str, Any], code: str
) -> dict[str, Any] | None:
    roster = athlete.get("roster") or {}
    for pool in (roster.get("jumps") or [], roster.get("spins") or [], roster.get("steps") or []):
        for entry in pool:
            if entry.get("code") == code:
                return entry
    return None
