"""Generate ISU Comm 2770 International Novice requirements profiles.

Source: ISU Communication No. 2770 (International Novice Competitions 2026/27).
Replaces Comm 2699 for the 2026-27 season.

Run: uv run python scripts/build_novice_profiles_pack.py
"""

from __future__ import annotations

import json

from paths import PROFILES

SEASON = "2026-27"
PROFILE_DOCUMENT_VERSION = "1.0.0"
SINGLES_DOCUMENT_VERSION = "1.1.0"
PROFILE_STATUS_OFFICIAL = "official"
SOV_ID = "isu.comm2786.sov.2026-27"
COMM = "ISU Communication No. 2770 (International Novice Competitions 2026/27)"
COMM_URL = (
    "https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/"
    "Governance/Transparency/ISU-Communications/"
    "2770-SP-Novice-Guidelines-2026-27--1773847099-7438.pdf"
)


def two_spins(combination: tuple[str, list[str]], other: tuple[str, str, list[str]]) -> dict:
    combo_must, combo_names = combination
    other_id, other_must, other_names = other
    return {
        "count": 2,
        "distinctAbbrev": True,
        "requirements": [
            {
                "id": "spin_combo",
                "must": combo_must,
                "match": {"op": "abbrev_in", "values": combo_names},
            },
            {
                "id": other_id,
                "must": other_must,
                "match": {"op": "abbrev_in", "values": other_names},
            },
        ],
    }


STATIONARY = ["CSp", "SSp", "LSp", "USp"]
CHANGE_FOOT = ["CCSp", "CSSp", "CLSp", "CUSp"]
CHANGE_FOOT_COMBO = ("spin combination with change of foot, no flying entry", ["CCoSp"])

BASIC_FS_SPINS = two_spins(
    ("spin combination (change of foot optional)", ["CoSp", "CCoSp", "FCoSp", "FCCoSp"]),
    ("single_pos", "spin in one position, no change of foot, no flying entry", STATIONARY),
)

INTERMEDIATE_FS_SPINS = two_spins(
    ("spin combination (change of foot optional), no flying entry", ["CoSp", "CCoSp"]),
    (
        "single_pos",
        "spin in one position (change of foot or flying entry allowed)",
        [f"{fly}{name}" for fly in ("", "F") for name in (*STATIONARY, *CHANGE_FOOT)],
    ),
)

ADVANCED_SP_SPINS_GIRLS = two_spins(
    CHANGE_FOOT_COMBO,
    (
        "single_pos",
        "spin in one position without change of foot (layback or sit), no flying entry",
        ["LSp", "SSp"],
    ),
)

ADVANCED_SP_SPINS_BOYS = two_spins(
    CHANGE_FOOT_COMBO,
    ("single_pos", "spin in one position with change of foot (sit), no flying entry", ["CSSp"]),
)

ADVANCED_SP_COMBO = {
    "count": 1,
    "legs": 2,
    "patterns": ["double+double", "double+triple"],
    "secondJump": {"type": "T", "minRot": 2, "maxRot": 3},
    "forbidRepeatOf": ["requiredAxel", "soloNonAxel"],
    "forbidTypes": ["Eu"],
    "note": "2026/27 Advanced Novice SP",
}

ADVANCED_SP_STSQ = {
    "count": 1,
    "max": 1,
    "requiredTurnPresets": ["novice.fo-counter", "novice.bo-loop"],
    "coverage": "allInOne",
}

ADVANCED_FS_SPINS = two_spins(
    CHANGE_FOOT_COMBO,
    ("flying_camel", "flying camel spin (no change of foot)", ["FCSp"]),
)

EULER_NOTE = (
    "Euler (half-loop) in combo/sequence: called but not counted as listed jump; "
    "once per FS; no change of foot after Euler; combo without Euler if using combo+sequence pattern"
)

VARIETY_BONUS_NOTE = (
    "Variety jump bonus (Comm 2770 §2.4): +2.0 in FS when all 6 jump types present (valid elements)"
)

VARIETY_BONUS = {
    "points": 2.0,
    "types": ["A", "T", "S", "Lo", "F", "Lz"],
    "note": "Comm 2770 §2.4 — all 6 types in listed jumps",
}

FS_JUMP_LAYOUT = {
    "upTo": True,
    "alternatives": [
        {"combos": 2, "sequences": 0},
        {"combos": 1, "sequences": 1, "comboWithoutEuler": True},
    ]
}

FS_EULER = {"maxPerProgram": 1, "excludedFromLegCount": True}

FS_COMBO_LEGS = {"min": 2, "max": 2}

FS_SEQUENCE_BASIC = {
    "legs": {"min": 2, "max": 2},
    "axelPositions": [2],
    "maxLegsWhenPairedWithThree": 2,
}

FS_SEQUENCE_ADVANCED = {
    "legs": {"min": 2, "max": 3},
    "axelPositions": [2, 3],
    "maxLegsWhenPairedWithThree": 2,
}

FS_COMBO_LEGS_ADVANCED = {"min": 2, "max": 3}

REPEAT_CAPS_BASIC = {
    "maxRotations": 2,
    "forbidQuadruple": True,
    "basicRepeat": {"oneSingle": 1, "oneDouble": 1},
}

REPEAT_CAPS_ADVANCED_FS = {
    "maxRotations": 3,
    "forbidQuadruple": True,
    "maxPerType": 2,
    "maxExecutionsSameJump": 2,
    "tripleRepeatInMulti": 2,
}

ADV_ACHIEVEMENT_SP = {
    "maxTotal": 2,
    "orderMatters": True,
    "slots": [
        {"id": "2a", "match": {"type": "A", "rotations": 2}, "points": 1, "maxAwards": 1},
        {
            "id": "triple",
            "match": {"minRotations": 3},
            "points": 1,
            "maxAwards": 1,
            "distinctBy": "type",
        },
    ],
    "note": "Comm 2770 §2.4 — Advanced Novice SP: +1 2A, +1 triple",
}

ADV_ACHIEVEMENT_FS = {
    "maxTotal": 3,
    "orderMatters": True,
    "slots": [
        {"id": "2a", "match": {"type": "A", "rotations": 2}, "points": 1, "maxAwards": 1},
        {
            "id": "triple",
            "match": {"minRotations": 3},
            "points": 1,
            "maxAwards": 2,
            "distinctBy": "type",
        },
    ],
    "note": "Comm 2770 §2.4 — Advanced Novice FS: +1 2A, +2 different triples",
}

SP_EULER = {"forbidInSpCombo": True}

FS_JUMPS_BASIC = {
    "layout": FS_JUMP_LAYOUT,
    "sequence": FS_SEQUENCE_BASIC,
    "comboLegs": FS_COMBO_LEGS,
    "euler": FS_EULER,
    "repeatCaps": REPEAT_CAPS_BASIC,
}

FS_JUMPS_ADVANCED = {
    "layout": FS_JUMP_LAYOUT,
    "sequence": FS_SEQUENCE_ADVANCED,
    "comboLegs": FS_COMBO_LEGS_ADVANCED,
    "euler": FS_EULER,
    "repeatCaps": REPEAT_CAPS_ADVANCED_FS,
}

BOX_RULE = (
    "A jump not satisfying requirements has no value but still blocks an empty jumping box."
)

SINGLES_PACK = [
    # Basic Novice — FS only (2:30)
    {
        "slug": "basic-novice-ladies-fs",
        "category": "basic-novice",
        "gender": "ladies",
        "segment": "free",
        "duration": 150,
        "jumps": {
            "passes": 5,
            "passesAreMaximum": True,
            "requiredAxel": {"axelType": True},
            "boxes": 5,
            "varietyBonus": VARIETY_BONUS,
            **FS_JUMPS_BASIC,
        },
        "spins": BASIC_FS_SPINS,
        "sequences": {"stepSequence": {"count": 1, "max": 1}},
        "notPermitted": {"choreoSequence": True},
        "wellBalanced": [
            "Max 5 jump elements; up to 2 combos or 1 combo (no Euler) + 1 sequence (2 jumps each)",
            EULER_NOTE,
            "No triple/quadruple jumps; repeat rules per Comm 2770 §2.1",
            "2 spins: combo (change of foot optional) + single-position basic (camel/sit/layback/upright), no flying on latter",
            "StSq: skating movement required; twizzle min 2 rev for difficult turn credit",
            "Levels capped at 2",
            VARIETY_BONUS_NOTE,
        ],
    },
    {
        "slug": "basic-novice-men-fs",
        "category": "basic-novice",
        "gender": "men",
        "segment": "free",
        "duration": 150,
        "jumps": {
            "passes": 5,
            "passesAreMaximum": True,
            "requiredAxel": {"axelType": True},
            "boxes": 5,
            "varietyBonus": VARIETY_BONUS,
            **FS_JUMPS_BASIC,
        },
        "spins": BASIC_FS_SPINS,
        "sequences": {"stepSequence": {"count": 1, "max": 1}},
        "notPermitted": {"choreoSequence": True},
        "wellBalanced": [
            "Max 5 jump elements; up to 2 combos or 1 combo (no Euler) + 1 sequence (2 jumps each)",
            EULER_NOTE,
            "No triple/quadruple jumps; repeat rules per Comm 2770 §2.1",
            "2 spins: combo (change of foot optional) + single-position basic (camel/sit/layback/upright), no flying on latter",
            "StSq: skating movement required; twizzle min 2 rev for difficult turn credit",
            "Levels capped at 2",
            VARIETY_BONUS_NOTE,
        ],
    },
    # Intermediate Novice — FS only (2:30 per Comm 2770; was 3:00 in 2699)
    {
        "slug": "intermediate-novice-ladies-fs",
        "category": "intermediate-novice",
        "gender": "ladies",
        "segment": "free",
        "duration": 150,
        "jumps": {
            "passes": 5,
            "passesAreMaximum": True,
            "requiredAxel": {"axelType": True},
            "boxes": 5,
            "varietyBonus": VARIETY_BONUS,
            **FS_JUMPS_BASIC,
        },
        "spins": INTERMEDIATE_FS_SPINS,
        "sequences": {"stepSequence": {"count": 1, "max": 1}},
        "notPermitted": {"choreoSequence": True},
        "wellBalanced": [
            "Max 5 jump elements; up to 2 combos or 1 combo (no Euler) + 1 sequence (2 jumps each)",
            EULER_NOTE,
            "No triple/quadruple jumps; repeat rules per Comm 2770 §2.2",
            "2 spins: combo (no flying entry) + single-position spin (change of foot or flying allowed on latter)",
            "StSq: skating movement required; twizzle min 2 rev",
            "Levels capped at 2",
            VARIETY_BONUS_NOTE,
        ],
    },
    {
        "slug": "intermediate-novice-men-fs",
        "category": "intermediate-novice",
        "gender": "men",
        "segment": "free",
        "duration": 150,
        "jumps": {
            "passes": 5,
            "passesAreMaximum": True,
            "requiredAxel": {"axelType": True},
            "boxes": 5,
            "varietyBonus": VARIETY_BONUS,
            **FS_JUMPS_BASIC,
        },
        "spins": INTERMEDIATE_FS_SPINS,
        "sequences": {"stepSequence": {"count": 1, "max": 1}},
        "notPermitted": {"choreoSequence": True},
        "wellBalanced": [
            "Max 5 jump elements; up to 2 combos or 1 combo (no Euler) + 1 sequence (2 jumps each)",
            EULER_NOTE,
            "No triple/quadruple jumps; repeat rules per Comm 2770 §2.2",
            "2 spins: combo (no flying entry) + single-position spin (change of foot or flying allowed on latter)",
            "StSq: skating movement required; twizzle min 2 rev",
            "Levels capped at 2",
            VARIETY_BONUS_NOTE,
        ],
    },
    # Advanced Novice — SP (2:20) + FS (3:00)
    {
        "slug": "advanced-novice-ladies-sp",
        "category": "advanced-novice",
        "gender": "ladies",
        "segment": "short",
        "duration": 140,
        "jumps": {
            "passes": 3,
            "requiredAxel": {"axelType": True},
            "soloNonAxel": {"min": 1},
            "combination": ADVANCED_SP_COMBO,
            "euler": SP_EULER,
            "achievementBonus": ADV_ACHIEVEMENT_SP,
            "boxes": 3,
        },
        "spins": ADVANCED_SP_SPINS_GIRLS,
        "sequences": {"stepSequence": ADVANCED_SP_STSQ},
        "notPermitted": {"choreoSequence": True},
        "requiredElements": [
            "Axel (single or double)",
            "Double or triple solo jump (distinct from axel)",
            "Jump combination: 2 doubles or double+triple; second jump must be double/triple Toe Loop (2026/27)",
            "Layback/sideways or sit spin, no change of foot, no flying (min 6 rev)",
            "Spin combination, one change of foot, no flying entry (min 5+5 rev)",
            "Step sequence; feature 4 requires forward outside counter + backward outside loop (2026/27)",
            "No Euler in SP jump combination",
        ],
    },
    {
        "slug": "advanced-novice-men-sp",
        "category": "advanced-novice",
        "gender": "men",
        "segment": "short",
        "duration": 140,
        "jumps": {
            "passes": 3,
            "requiredAxel": {"axelType": True},
            "soloNonAxel": {"min": 1},
            "combination": ADVANCED_SP_COMBO,
            "euler": SP_EULER,
            "achievementBonus": ADV_ACHIEVEMENT_SP,
            "boxes": 3,
        },
        "spins": ADVANCED_SP_SPINS_BOYS,
        "sequences": {"stepSequence": ADVANCED_SP_STSQ},
        "notPermitted": {"choreoSequence": True},
        "requiredElements": [
            "Axel (single or double)",
            "Double or triple solo jump (distinct from axel)",
            "Jump combination: 2 doubles or double+triple; second jump must be double/triple Toe Loop (2026/27)",
            "Sit spin with change of foot, no flying (min 5+5 rev)",
            "Spin combination, one change of foot, no flying entry (min 5+5 rev)",
            "Step sequence; feature 4 requires forward outside counter + backward outside loop (2026/27)",
            "No Euler in SP jump combination",
        ],
    },
    {
        "slug": "advanced-novice-ladies-fs",
        "category": "advanced-novice",
        "gender": "ladies",
        "segment": "free",
        "duration": 180,
        "jumps": {
            "passes": 5,
            "passesAreMaximum": True,
            "requiredAxel": {"axelType": True},
            "boxes": 5,
            "varietyBonus": VARIETY_BONUS,
            "achievementBonus": ADV_ACHIEVEMENT_FS,
            **FS_JUMPS_ADVANCED,
        },
        "spins": ADVANCED_FS_SPINS,
        "sequences": {"choreoSequence": {"count": 1, "max": 1}},
        "notPermitted": {"stepSequence": True},
        "wellBalanced": [
            "Max 5 jump elements (Comm 2770 §2.3; was 6 in 2699)",
            "Up to 2 combos or 1 combo (no Euler) + 1 sequence (one up to 3 jumps)",
            EULER_NOTE,
            "No quadruple jumps; same jump type max 2× in program (was 3× in 2699)",
            "Flying camel spin (min 6 rev, no change of foot) + spin combo with change of foot (no flying entry)",
            "Choreographic sequence (min 2 different skating movements); no step sequence",
            "Advanced bonus: 2A + up to 2 different triples in FS; variety bonus +2.0 for 6 jump types",
            "Levels capped at 3",
        ],
    },
    {
        "slug": "advanced-novice-men-fs",
        "category": "advanced-novice",
        "gender": "men",
        "segment": "free",
        "duration": 180,
        "jumps": {
            "passes": 5,
            "passesAreMaximum": True,
            "requiredAxel": {"axelType": True},
            "boxes": 5,
            "varietyBonus": VARIETY_BONUS,
            "achievementBonus": ADV_ACHIEVEMENT_FS,
            **FS_JUMPS_ADVANCED,
        },
        "spins": ADVANCED_FS_SPINS,
        "sequences": {"choreoSequence": {"count": 1, "max": 1}},
        "notPermitted": {"stepSequence": True},
        "wellBalanced": [
            "Max 5 jump elements (Comm 2770 §2.3; was 6 in 2699)",
            "Up to 2 combos or 1 combo (no Euler) + 1 sequence (one up to 3 jumps)",
            EULER_NOTE,
            "No quadruple jumps; same jump type max 2× in program (was 3× in 2699)",
            "Flying camel spin (min 6 rev, no change of foot) + spin combo with change of foot (no flying entry)",
            "Choreographic sequence (min 2 different skating movements); no step sequence",
            "Advanced bonus: 2A + up to 2 different triples in FS; variety bonus +2.0 for 6 jump types",
            "Levels capped at 3",
        ],
    },
]

PAIRS_PACK = [
    {
        "slug": "basic-novice-pairs-fs",
        "discipline": "pairs",
        "category": "basic-novice",
        "gender": "pairs",
        "segment": "free",
        "duration": 180,
        "elements": {
            "passes": 7,
            "typeMins": {
                "pair_lift": 2,
                "throw_jump": 1,
                "jump": 1,
                "pair_spin": 1,
                "step_sequence": 1,
            },
        },
        "wellBalanced": [
            "Max 2 lifts (Group 1 and/or 2; one-arm holds not allowed; same group → different take-off)",
            "1 throw jump (single), 1 solo jump (single or double)",
            "1 solo spin or pair spin (rev minimums per Comm 2770 §3.1)",
            "1 pivot figure",
            "1 step sequence; twizzle min 2 rev for difficult turn credit",
            "Levels capped at 2",
        ],
    },
    {
        "slug": "advanced-novice-pairs-sp",
        "discipline": "pairs",
        "category": "advanced-novice",
        "gender": "pairs",
        "segment": "short",
        "duration": 140,
        "elements": {
            "passes": 6,
            "typeMins": {
                "pair_lift": 1,
                "pair_twist": 1,
                "jump": 1,
                "spin": 1,
                "death_spiral": 1,
                "step_sequence": 1,
            },
        },
        "requiredElements": [
            "Lift Groups 1–4 (one-arm holds not allowed)",
            "Twist lift (single or double)",
            "Solo jump (double)",
            "Solo spin combination (5+5 or 6 rev)",
            "Death spiral (L2+ bonus eligible)",
            "Step sequence; twizzle min 2 rev",
        ],
        "notPermitted": {"choreoSequence": True},
    },
    {
        "slug": "advanced-novice-pairs-fs",
        "discipline": "pairs",
        "category": "advanced-novice",
        "gender": "pairs",
        "segment": "free",
        "duration": 180,
        "elements": {
            "passes": 7,
            "typeMins": {
                "pair_lift": 2,
                "throw_jump": 1,
                "jump": 1,
                "pair_spin": 1,
                "death_spiral": 1,
            },
        },
        "sequences": {"choreoSequence": {"count": 1}},
        "wellBalanced": [
            "Max 2 lifts (Groups 1–4; same group → different take-off; G3/G4 cannot repeat group)",
            "1 throw (double), 1 solo jump (double)",
            "Pair spin combination (min 6 rev), death spiral, choreographic sequence",
            "Death spiral L2+ bonus eligible (max 1 per program)",
            "Levels capped at 3",
        ],
    },
]


def profile_id(entry: dict) -> str:
    seg = "sp" if entry["segment"] == "short" else "fs"
    discipline = entry.get("discipline") or (
        "pairs" if entry.get("gender") == "pairs" else "singles"
    )
    return f"isu.{discipline}.{SEASON}.{entry['category']}.{entry['gender']}.{seg}"


def build_singles_profile(entry: dict) -> dict:
    seg = entry["segment"]
    out: dict = {
        "$schema": "https://chorecode.org/schema/v0.2/requirements.schema.json",
        "profileId": profile_id(entry),
        "version": SINGLES_DOCUMENT_VERSION,
        "status": PROFILE_STATUS_OFFICIAL,
        "sovTableId": SOV_ID,
        "season": SEASON,
        "source": f"{COMM}; {COMM_URL}",
        "discipline": "singles",
        "segment": seg,
        "category": entry["category"],
        "gender": entry["gender"],
        "durationSec": {"target": entry["duration"], "toleranceSec": 10},
        "jumps": {**entry["jumps"], "boxBlockingRule": BOX_RULE},
        "spins": entry["spins"],
        "sequences": entry.get("sequences", {"stepSequence": {"count": 1}}),
    }
    if entry.get("notPermitted"):
        out["notPermitted"] = entry["notPermitted"]
    if entry.get("requiredElements"):
        out["requiredElements"] = entry["requiredElements"]
    if entry.get("wellBalanced"):
        out["wellBalanced"] = entry["wellBalanced"]
    return out


def build_pairs_profile(entry: dict) -> dict:
    out: dict = {
        "$schema": "https://chorecode.org/schema/v0.2/requirements.schema.json",
        "profileId": profile_id(entry),
        "version": PROFILE_DOCUMENT_VERSION,
        "status": PROFILE_STATUS_OFFICIAL,
        "sovTableId": SOV_ID,
        "season": SEASON,
        "source": f"{COMM}; {COMM_URL}",
        "discipline": "pairs",
        "segment": entry["segment"],
        "category": entry["category"],
        "gender": entry["gender"],
        "durationSec": {"target": entry["duration"], "toleranceSec": 10},
    }
    if entry.get("elements"):
        out["elements"] = entry["elements"]
    if entry.get("sequences"):
        out["sequences"] = entry["sequences"]
    if entry.get("requiredElements"):
        out["requiredElements"] = entry["requiredElements"]
    if entry.get("wellBalanced"):
        out["wellBalanced"] = entry["wellBalanced"]
    if entry.get("notPermitted"):
        out["notPermitted"] = entry["notPermitted"]
    return out


def main() -> None:
    written: list[str] = []
    for entry in [*SINGLES_PACK, *PAIRS_PACK]:
        pid = profile_id(entry)
        filename = f"profile.{SEASON}.{entry['slug']}.json"
        path = PROFILES / filename
        body = (
            build_pairs_profile(entry)
            if entry.get("discipline") == "pairs" or entry.get("gender") == "pairs"
            else build_singles_profile(entry)
        )
        path.write_text(json.dumps(body, indent=2) + "\n", encoding="utf-8")
        written.append(f"{pid} -> profiles/{filename}")
    print("[SUCCESS]: wrote", len(written), "Comm 2770 novice profiles for", SEASON)
    for line in written:
        print(" ", line)


if __name__ == "__main__":
    main()
