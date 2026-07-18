#!/usr/bin/env python3
"""Three-axis age group resolver — parity with TypeScript."""

from __future__ import annotations

import json
import sys

from age_groups import resolve_athlete_level, resolve_pcs_baseline

BASE_ROSTER = {"jumps": [], "spins": [], "steps": []}


def planned_pcs_total(components: dict[str, float]) -> float:
    return round(
        (
            components["composition"]
            + components["presentation"]
            + components["skatingSkills"]
        )
        * components["segmentFactor"],
        2,
    )


def main() -> int:
    failed = 0

    legacy = {
        "athleteId": "t1",
        "label": "Legacy junior",
        "discipline": "singles",
        "ageGroup": "junior",
        "roster": BASE_ROSTER,
    }
    comps, source = resolve_pcs_baseline(legacy, "short")
    if source != "age-preset" or comps["composition"] != 6.75:
        print("[FAIL] legacy junior")
        failed += 1
    if planned_pcs_total(comps) != 20.0:
        print("[FAIL] legacy junior PCS total")
        failed += 1

    grassroots = {
        "athleteId": "t2",
        "discipline": "singles",
        "jurisdiction": "usfs",
        "domesticLevel": "grassroots",
        "roster": BASE_ROSTER,
    }
    comps, source = resolve_pcs_baseline(grassroots, "short")
    if comps["composition"] != 2.5:
        print("[FAIL] usfs grassroots")
        failed += 1

    both = {
        "athleteId": "t4",
        "discipline": "singles",
        "jurisdiction": "deu",
        "domesticLevel": "novice-u10",
        "isuCategory": "junior",
        "roster": BASE_ROSTER,
    }
    comps, _ = resolve_pcs_baseline(both, "short")
    if comps["composition"] != 6.75:
        print("[FAIL] isu wins over domestic")
        failed += 1

    empty = {"athleteId": "t6", "discipline": "singles", "roster": BASE_ROSTER}
    comps, source = resolve_pcs_baseline(empty, "short")
    if source != "unset" or comps["composition"] != 0:
        print("[FAIL] unset axes")
        failed += 1

    level = resolve_athlete_level(
        {"discipline": "singles", "isuCategory": "advanced-novice", "roster": BASE_ROSTER}
    )
    if not level or level.get("glideSpeedMps") != 4.5:
        print("[FAIL] advanced novice glide")
        failed += 1

    if failed:
        return 1
    print(json.dumps({"ok": True}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
