"""Jump sequence content rules — Python parity."""

from __future__ import annotations

from typing import Any

from jump_legs import is_sequence_element, listed_legs


def evaluate_jump_sequence(
    doc: dict[str, Any], profile: dict[str, Any]
) -> list[tuple[str, str]]:
    seq_rule = (profile.get("jumps") or {}).get("sequence") or {}
    if not seq_rule:
        return []

    findings: list[tuple[str, str]] = []

    def ok(msg: str) -> None:
        findings.append(("PASS", msg))

    def fail(msg: str) -> None:
        findings.append(("FAIL", msg))

    sequences = [
        e
        for e in doc.get("events", [])
        if e.get("kind") == "element"
        and is_sequence_element(
            e.get("element", {}).get("type"), e.get("element", {}).get("code", "")
        )
    ]
    if not sequences:
        return findings

    axel_positions = seq_rule.get("axelPositions") or [2]
    min_l = (seq_rule.get("legs") or {}).get("min", 2)
    max_l = (seq_rule.get("legs") or {}).get("max", 2)

    for seq in sequences:
        code = seq["element"]["code"]
        legs = listed_legs(code)
        if len(legs) < min_l or len(legs) > max_l:
            fail(f"Jump sequence — {len(legs)} listed legs in {code}; require {min_l}–{max_l}.")
            continue
        axel_at = [i + 1 for i, leg in enumerate(legs) if leg["type"] == "A"]
        if not any(pos in axel_at for pos in axel_positions):
            fail(
                f"Jump sequence — axel must be in position {' or '.join(str(p) for p in axel_positions)}; found {code}."
            )
            continue
        ok(f"Jump sequence — {code}; axel in required position.")

    return findings
