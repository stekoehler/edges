"""Step sequence turn preset requirements — Python parity."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
PRESETS_PATH = ROOT / "data" / "compliance" / "turn-presets.json"


def load_turn_presets() -> dict[str, dict[str, str]]:
    data = json.loads(PRESETS_PATH.read_text(encoding="utf-8"))
    return data.get("presets", {})


def _linked_turn_codes(doc: dict[str, Any], container_id: str) -> list[str]:
    codes: list[str] = []
    for event in doc.get("events", []):
        if event.get("stepSequenceRef") != container_id:
            continue
        el = event.get("element") or {}
        code = el.get("code") or event.get("label") or ""
        if code:
            codes.append(code)
    return codes


def evaluate_step_sequence_requirements(
    doc: dict[str, Any], profile: dict[str, Any]
) -> list[tuple[str, str]]:
    step_rule = (profile.get("sequences") or {}).get("stepSequence") or {}
    preset_ids = step_rule.get("requiredTurnPresets") or []
    if not preset_ids:
        return []

    findings: list[tuple[str, str]] = []
    presets = load_turn_presets()

    def ok(msg: str) -> None:
        findings.append(("PASS", msg))

    def fail(msg: str) -> None:
        findings.append(("FAIL", msg))

    def warn(msg: str) -> None:
        findings.append(("WARN", msg))

    containers = [
        e
        for e in doc.get("events", [])
        if e.get("kind") == "element" and e.get("element", {}).get("type") == "step_sequence"
    ]
    need = step_rule.get("count", 0)
    if len(containers) < need:
        fail(f"Step sequence — {len(containers)} present; profile requires {need}.")
        return findings

    if step_rule.get("coverage") == "acrossSequences":
        return findings

    for container in containers[:need]:
        code = container.get("element", {}).get("code", "StSq")
        turns = _linked_turn_codes(doc, container["id"])
        if not turns:
            warn(f"Step sequence not compiled — link turns to verify feature requirements ({code}).")
            continue

        missing: list[str] = []
        for preset_id in preset_ids:
            preset = presets.get(preset_id)
            if not preset:
                warn(f"Step sequence — unknown turn preset {preset_id}.")
                continue
            if preset["matchCode"] not in turns:
                missing.append(preset["label"])

        if missing:
            fail(f"Step sequence — {' and '.join(missing)} missing from compiled turns.")
            continue

        labels = " + ".join(presets.get(pid, {}).get("label", pid) for pid in preset_ids)
        ok(f"Step sequence — {labels} present in compiled turns (edge not verified).")

    return findings
