"""Generate ISU singles requirements profiles for a season pack.

Run: uv run python scripts/build_profiles_pack.py
"""

from __future__ import annotations

import json
from pathlib import Path

from paths import PROFILES

SEASON = "2026-27"
PROFILE_DOCUMENT_VERSION = "1.0.0"
PROFILE_STATUS_OFFICIAL = "official"
SOV_ID = "isu.comm2786.sov.2026-27"
HANDBOOK = "ISU Technical Panel Handbook Single Skating 2026-27"
PAIRS_HANDBOOK = "ISU Sports Rules Single & Pair Skating 2026-27 (Rule 620/621)"
SOV_COMM = "ISU Communication No. 2786 (2026-27 SOV)"
PAIRS_SOV_COMM = "ISU Communication No. 2786 (pair elements; carry-forward from 2707 pending re-verify)"

SP_SPINS = {
    "count": 3,
    "distinctAbbrev": True,
    "requirements": [
        {
            "id": "flying",
            "must": "flying spin",
            "match": {"op": "prefix", "value": "F"},
        },
        {
            "id": "changefoot_combo",
            "must": "spin combination with change of foot",
            "match": {"op": "contains", "value": "Co"},
        },
        {
            "id": "single_pos",
            "must": "spin in one position (layback/camel/sit)",
        },
    ],
}

FS_SPINS = {
    "count": 3,
    "distinctAbbrev": True,
    "requirements": [
        {
            "id": "flying",
            "must": "flying spin",
            "match": {"op": "prefix", "value": "F"},
        },
        {
            "id": "changefoot_combo",
            "must": "spin combination with change of foot",
            "match": {"op": "contains", "value": "Co"},
        },
    ],
}

PACK = [
    # SP
    {
        "slug": "junior-ladies-sp",
        "category": "junior",
        "gender": "ladies",
        "segment": "short",
        "duration": 150,
        "jumps": {
            "passes": 3,
            "requiredAxel": {"code": "2A"},
            "soloNonAxel": {"min": 1},
            "combination": {"count": 1, "allowTwoDoubles": True},
            "boxes": 3,
        },
        "notPermitted": {"choreoSequence": True},
    },
    {
        "slug": "junior-men-sp",
        "category": "junior",
        "gender": "men",
        "segment": "short",
        "duration": 150,
        "jumps": {
            "passes": 3,
            "requiredAxel": {"code": "1A"},
            "soloNonAxel": {"min": 1},
            "combination": {"count": 1, "allowTwoDoubles": True},
            "boxes": 3,
        },
        "notPermitted": {"choreoSequence": True},
    },
    {
        "slug": "senior-ladies-sp",
        "category": "senior",
        "gender": "ladies",
        "segment": "short",
        "duration": 160,
        "jumps": {
            "passes": 3,
            "requiredAxel": {"code": "2A"},
            "soloNonAxel": {"min": 1},
            "combination": {"count": 1},
            "boxes": 3,
        },
        "notPermitted": {"choreoSequence": True},
    },
    {
        "slug": "senior-men-sp",
        "category": "senior",
        "gender": "men",
        "segment": "short",
        "duration": 160,
        "jumps": {
            "passes": 3,
            "requiredAxel": {"code": "2A"},
            "soloNonAxel": {"min": 1},
            "combination": {"count": 1},
            "boxes": 3,
        },
        "notPermitted": {"choreoSequence": True},
    },
    # FS
    {
        "slug": "junior-ladies-fs",
        "category": "junior",
        "gender": "ladies",
        "segment": "free",
        "duration": 210,
        "jumps": {"passes": 7, "boxes": 7},
        "sequences": {"stepSequence": {"count": 1}, "choreoSequence": {"count": 1}},
    },
    {
        "slug": "junior-men-fs",
        "category": "junior",
        "gender": "men",
        "segment": "free",
        "duration": 210,
        "jumps": {"passes": 7, "boxes": 7},
        "sequences": {"stepSequence": {"count": 1}, "choreoSequence": {"count": 1}},
    },
    {
        "slug": "senior-ladies-fs",
        "category": "senior",
        "gender": "ladies",
        "segment": "free",
        "duration": 240,
        "jumps": {"passes": 7, "boxes": 7},
        "sequences": {"stepSequence": {"count": 1}, "choreoSequence": {"count": 1}},
    },
    {
        "slug": "senior-men-fs",
        "category": "senior",
        "gender": "men",
        "segment": "free",
        "duration": 270,
        "jumps": {"passes": 7, "boxes": 7},
        "sequences": {"stepSequence": {"count": 1}, "choreoSequence": {"count": 1}},
    },
]


PAIRS_SP_ELEMENTS = {
    "passes": 7,
    "typeMins": {
        "pair_lift": 1,
        "pair_twist": 1,
        "throw_jump": 1,
        "jump": 1,
        "pair_spin": 1,
        "death_spiral": 1,
        "step_sequence": 1,
    },
}

PAIRS_SP_COMMON = [
    "Any hip lift take-off (Group Three)",
    "Twist lift (double or triple)",
    "Pair spin combination",
    "Death spiral forward inside",
    "Step sequence fully utilizing the ice surface",
]

PAIRS_PACK = [
    {
        "slug": "junior-pairs-sp",
        "discipline": "pairs",
        "category": "junior",
        "gender": "pairs",
        "segment": "short",
        "duration": 160,
        "elements": PAIRS_SP_ELEMENTS,
        "requiredElements": PAIRS_SP_COMMON[:2]
        + [
            "Double or triple loop throw jump",
            "Double Lutz or double Axel solo jump",
        ]
        + PAIRS_SP_COMMON[2:],
        "notPermitted": {"choreoSequence": True},
    },
    {
        "slug": "senior-pairs-sp",
        "discipline": "pairs",
        "category": "senior",
        "gender": "pairs",
        "segment": "short",
        "duration": 160,
        "elements": PAIRS_SP_ELEMENTS,
        "requiredElements": PAIRS_SP_COMMON[:2]
        + [
            "Throw jump (double or triple)",
            "Solo jump (double or triple)",
        ]
        + PAIRS_SP_COMMON[2:],
        "notPermitted": {"choreoSequence": True},
    },
    {
        "slug": "junior-pairs-fs",
        "discipline": "pairs",
        "category": "junior",
        "gender": "pairs",
        "segment": "free",
        "duration": 210,
        "wellBalanced": [
            "Max 2 lifts (not same group), 1 twist, 2 different throw jumps",
            "Max 1 solo jump, 1 jump combo/sequence, 1 choreographic pair spin, 1 death spiral",
        ],
    },
    {
        "slug": "senior-pairs-fs",
        "discipline": "pairs",
        "category": "senior",
        "gender": "pairs",
        "segment": "free",
        "duration": 240,
        "wellBalanced": [
            "Max 2 lifts (not same group), 1 choreographic pair lift, 1 twist, 2 different throw jumps",
            "Max 1 solo jump, 1 jump combo/sequence, 1 choreographic pair spin",
            "Death spiral different from Short Program",
        ],
    },
]


def profile_id(entry: dict) -> str:
    seg = "sp" if entry["segment"] == "short" else "fs"
    discipline = entry.get("discipline") or ("pairs" if entry.get("gender") == "pairs" else "singles")
    return f"isu.{discipline}.{SEASON}.{entry['category']}.{entry['gender']}.{seg}"


def build_singles_profile(entry: dict) -> dict:
    seg = entry["segment"]
    out: dict = {
        "$schema": "https://chorecode.org/schema/v0.2/requirements.schema.json",
        "profileId": profile_id(entry),
        "version": PROFILE_DOCUMENT_VERSION,
        "status": PROFILE_STATUS_OFFICIAL,
        "sovTableId": SOV_ID,
        "season": SEASON,
        "source": f"{HANDBOOK}; {SOV_COMM}",
        "discipline": "singles",
        "segment": seg,
        "category": entry["category"],
        "gender": entry["gender"],
        "durationSec": {"target": entry["duration"], "toleranceSec": 10},
        "jumps": {
            **entry["jumps"],
            "boxBlockingRule": (
                "A jump not satisfying requirements has no value but still blocks an empty jumping box."
            ),
        },
        "spins": SP_SPINS if seg == "short" else FS_SPINS,
        "sequences": entry.get("sequences", {"stepSequence": {"count": 1}}),
    }
    if entry.get("notPermitted"):
        out["notPermitted"] = entry["notPermitted"]
    return out


def build_pairs_profile(entry: dict) -> dict:
    seg = entry["segment"]
    out: dict = {
        "$schema": "https://chorecode.org/schema/v0.2/requirements.schema.json",
        "profileId": profile_id(entry),
        "version": PROFILE_DOCUMENT_VERSION,
        "status": PROFILE_STATUS_OFFICIAL,
        "sovTableId": SOV_ID,
        "season": SEASON,
        "source": f"{PAIRS_HANDBOOK}; {PAIRS_SOV_COMM}",
        "discipline": "pairs",
        "segment": seg,
        "category": entry["category"],
        "gender": entry["gender"],
        "durationSec": {"target": entry["duration"], "toleranceSec": 10},
    }
    if entry.get("elements"):
        out["elements"] = entry["elements"]
    if entry.get("requiredElements"):
        out["requiredElements"] = entry["requiredElements"]
    if entry.get("wellBalanced"):
        out["wellBalanced"] = entry["wellBalanced"]
    if entry.get("notPermitted"):
        out["notPermitted"] = entry["notPermitted"]
    return out


def build_profile(entry: dict) -> dict:
    if entry.get("discipline") == "pairs" or entry.get("gender") == "pairs":
        return build_pairs_profile(entry)
    return build_singles_profile(entry)


def main() -> None:
    written: list[str] = []
    for entry in [*PACK, *PAIRS_PACK]:
        pid = profile_id(entry)
        filename = f"profile.{SEASON}.{entry['slug']}.json"
        path = PROFILES / filename
        path.write_text(json.dumps(build_profile(entry), indent=2) + "\n", encoding="utf-8")
        written.append(f"{pid} -> profiles/{filename}")
    print("[SUCCESS]: wrote", len(written), "profiles for", SEASON)
    for line in written:
        print(" ", line)


if __name__ == "__main__":
    main()
