"""ChSq assessment from choreo moves — Python reference for TS parity."""

from __future__ import annotations

from dataclasses import dataclass

CHSQ_CODE = "ChSq1"


@dataclass
class ChSqAssessment:
    distinct_movements: int
    movement_keys: list[str]
    code: str
    valid: bool
    warnings: list[str]


def choreo_move_key(move: dict) -> str | None:
    expr = (move.get("expressionId") or "").strip()
    if expr:
        return expr
    label = (move.get("label") or "").strip()
    return label or None


def assess_chsq_from_moves(moves: list[dict]) -> ChSqAssessment:
    keys: list[str] = []
    warnings: list[str] = []
    for m in moves:
        key = choreo_move_key(m)
        if key and key not in keys:
            keys.append(key)
    if len(moves) < 2:
        warnings.append("Choreographic sequence needs at least two movements.")
    elif len(keys) < 2:
        warnings.append("ISU requires at least two different choreographic movements.")
    return ChSqAssessment(
        distinct_movements=len(keys),
        movement_keys=keys,
        code=CHSQ_CODE,
        valid=len(moves) >= 2 and len(keys) >= 2,
        warnings=warnings,
    )
