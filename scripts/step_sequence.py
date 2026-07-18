"""StSq level derivation from notated turns — Python reference for TS parity."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from data_loader import load_turns_catalogue

TurnNotation = tuple[str, str, str, str]  # code, foot, edge, direction CCW|CW
Level = Literal["B", "2", "3", "4"]


@dataclass
class StSqAssessment:
    difficult_count: int
    difficult_types: list[str]
    both_direction_types: list[str]
    level: Level
    code: str


def assess_stsq_level(
    turns: list[TurnNotation],
    *,
    seq_prefix: str = "StSq",
    catalogue_id: str | None = None,
) -> StSqAssessment:
    cat = load_turns_catalogue(catalogue_id)
    rules = cat["stepSequenceRules"]
    diff_turn = set(rules["difficultTurns"])
    diff_step = set(rules["difficultSteps"])
    min_full = rules["minDifficultForFullLevel"]

    difficult = [t for t in turns if t[0] in diff_turn or t[0] in diff_step]
    types = {t[0] for t in difficult}
    by_dir: dict[str, set[str]] = {"CCW": set(), "CW": set()}
    for code, _foot, _edge, direction in difficult:
        if code in diff_turn:
            by_dir[direction].add(code)
    both_dirs = sorted(by_dir["CCW"] & by_dir["CW"])
    n = len(difficult)

    if n < 5:
        level: Level = "B"
    elif n < 8:
        level = "2"
    elif n < min_full:
        level = "3"
    else:
        level = "4" if len(both_dirs) >= 1 and len(types) >= 5 else "3"

    return StSqAssessment(
        difficult_count=n,
        difficult_types=sorted(types),
        both_direction_types=both_dirs,
        level=level,
        code=f"{seq_prefix}{level}",
    )


# Golden sequence from level_stsq.py proof
GOLDEN_SEQ: list[TurnNotation] = [
    ("Br", "L", "FO", "CCW"),
    ("Ro", "L", "BO", "CCW"),
    ("Co", "R", "BI", "CW"),
    ("Tw", "R", "FI", "CW"),
    ("Lo", "L", "BO", "CCW"),
    ("ChO", "R", "BI", "CCW"),
    ("Mo", "L", "FI", "CW"),
    ("Br", "R", "FO", "CW"),
    ("Co", "L", "BO", "CCW"),
    ("Tw", "L", "FI", "CCW"),
    ("Ro", "R", "BI", "CW"),
    ("Lo", "R", "FO", "CW"),
    ("3T", "L", "FO", "CCW"),
]
