"""Generate ISU singles requirements profiles for a season pack.

Run: uv run python scripts/build_profiles_pack.py
"""

from __future__ import annotations

import json
from pathlib import Path

from paths import PROFILES

SEASON = "2026-27"
PROFILE_DOCUMENT_VERSION = "1.0.0"
SINGLES_DOCUMENT_VERSION = "1.1.0"
PROFILE_STATUS_OFFICIAL = "official"
SOV_ID = "isu.comm2786.sov.2026-27"
HANDBOOK = "ISU Technical Panel Handbook Single Skating 2026-27 (15 July 2026)"
RULEBOOK = (
    "ISU Special Regulations Single & Pair Skating and Ice Dance 2026 "
    "(as of 12 June 2026), Rules 502, {rule}"
)
PAIRS_HANDBOOK = "ISU Sports Rules Single & Pair Skating 2026-27 (Rule 620/621)"
SOV_COMM = "ISU Communication No. 2786 (2026-27 SOV)"
PAIRS_SOV_COMM = "ISU Communication No. 2786 (pair elements; carry-forward from 2707 pending re-verify)"

ONE_STEP_SEQUENCE = {"stepSequence": {"count": 1, "max": 1}}
ONE_CHOREO_SEQUENCE = {"choreoSequence": {"count": 1, "max": 1}}


def spin_requirement(req_id: str, must: str, *names: str) -> dict:
    return {"id": req_id, "must": must, "match": {"op": "abbrev_in", "values": list(names)}}


def short_program(
    category: str,
    gender: str,
    *,
    axel: list[str],
    solo_jump: dict,
    patterns: list[str],
    flying: dict,
    single_position: dict,
    elements: list[str],
) -> dict:
    """Rule 611: seven prescribed elements."""
    return {
        "slug": f"{category}-{gender}-sp",
        "category": category,
        "gender": gender,
        "segment": "short",
        "duration": 160,
        "jumps": {
            "passes": 3,
            "requiredAxel": {"soloCodes": axel},
            "soloJump": solo_jump,
            "combination": {
                "count": 1,
                "legs": 2,
                "patterns": patterns,
                "forbidRepeatOf": ["requiredAxel", "soloNonAxel"],
                "forbidTypes": ["Eu"],
            },
            "euler": {"forbidInSpCombo": True},
            "secondHalfBonus": {"factor": 1.1, "lastElements": 1},
            "boxes": 3,
        },
        "spins": {
            "count": 3,
            "distinctAbbrev": True,
            "requirements": [
                flying,
                spin_requirement(
                    "changefoot_combo", "spin combination with one change of foot", "CCoSp"
                ),
                single_position,
            ],
            "differentPositions": ["flying", "single_pos"],
        },
        "sequences": ONE_STEP_SEQUENCE,
        "notPermitted": {"choreoSequence": True},
        "requiredElements": [
            *elements,
            "Spin combination with only one change of foot",
            "Step sequence fully utilizing the ice surface",
            "Combination jumps must differ from both solo jumps; no Euler; no quintuple jumps",
        ],
    }


ANY_FLYING_SPIN = spin_requirement("flying", "flying spin", "FCSp", "FSSp", "FLSp", "FUSp")
FLYING_CAMEL = spin_requirement("flying", "flying camel spin", "FCSp")

# Rule 612 — the free skate limits are the same for every senior and junior skater.
FS_JUMPS = {
    "passes": 6,
    "passesAreMaximum": True,
    "requiredAxel": {"axelType": True},
    "layout": {
        "upTo": True,
        "alternatives": [
            {"combos": 2, "sequences": 0},
            {"combos": 1, "sequences": 1, "comboWithoutEuler": True},
        ],
    },
    "sequence": {
        "legs": {"min": 2, "max": 3},
        "axelPositions": [2, 3],
        "maxLegsWhenPairedWithThree": 2,
    },
    "comboLegs": {"min": 2, "max": 3},
    "euler": {"maxPerProgram": 1, "excludedFromLegCount": True},
    "repeatCaps": {
        "maxPerType": 3,
        "maxExecutionsSameJump": 2,
        "maxExecutionsMinRotations": 2,
        "maxRepeatedTriplesUp": 2,
        "maxRepeatedQuadsUp": 1,
        "forbidQuintInMulti": True,
    },
    "secondHalfBonus": {"factor": 1.1, "lastElements": 3},
    "repeatedSolo": {"factor": 0.8, "minRotations": 3},
    "boxes": 6,
}

FS_SPINS = {
    "count": 3,
    "distinctAbbrev": True,
    "requirements": [
        ANY_FLYING_SPIN,
        spin_requirement(
            "spin_combo",
            "spin combination (change of foot optional)",
            "CoSp",
            "CCoSp",
            "FCoSp",
            "FCCoSp",
        ),
        spin_requirement("choreo_spin", "Choreographic Spin", "ChSp"),
    ],
}


def free_skate(category: str, gender: str) -> dict:
    senior = category == "senior"
    entry = {
        "slug": f"{category}-{gender}-fs",
        "category": category,
        "gender": gender,
        "segment": "free",
        "duration": 240 if senior else 210,
        "jumps": FS_JUMPS,
        "spins": FS_SPINS,
        "sequences": {**ONE_STEP_SEQUENCE, **ONE_CHOREO_SEQUENCE} if senior else ONE_CHOREO_SEQUENCE,
        "wellBalanced": [
            "Max 6 jump elements, one of them an Axel type jump",
            "Up to 2 combinations, or 1 combination without an Euler plus 1 sequence; "
            "one of them up to 3 jumps, the other up to 2",
            "Same jump type at most 3 times; any double at most twice",
            "Only 2 triples or quads may be done twice, and only one of those a quad or quint; "
            "a repeat as a second solo jump counts 80%",
            "Quintuple jumps as solo jumps only",
            "Max 3 spins: a flying spin, a spin combination and a choreographic spin",
            "Max 1 step sequence and 1 choreographic sequence"
            if senior
            else "Max 1 choreographic sequence; no step sequence",
        ],
    }
    if not senior:
        entry["notPermitted"] = {"stepSequence": True}
    return entry


PACK = [
    # The junior groups rotate every season: Rule 611 3. lists 2027-28 and 2028-29 too.
    short_program(
        "junior",
        "ladies",
        axel=["2A"],
        solo_jump={"codes": ["2Lz", "3Lz"]},
        patterns=["double+double", "double+triple", "triple+triple"],
        flying=FLYING_CAMEL,
        single_position=spin_requirement(
            "single_pos",
            "spin in one position without change of foot (layback or sit)",
            "LSp",
            "SSp",
        ),
        elements=[
            "Double Axel",
            "Double or triple Lutz",
            "Jump combination: two doubles, a double and a triple, or two triples",
            "Flying camel spin",
            "Layback/sideways leaning spin or sit spin without change of foot",
        ],
    ),
    short_program(
        "junior",
        "men",
        axel=["2A", "3A"],
        solo_jump={"codes": ["2Lz", "3Lz"]},
        patterns=["double+triple", "triple+triple"],
        flying=FLYING_CAMEL,
        single_position=spin_requirement(
            "single_pos", "spin in one position with one change of foot (sit)", "CSSp"
        ),
        elements=[
            "Double or triple Axel",
            "Double or triple Lutz",
            "Jump combination: a double and a triple, or two triples",
            "Flying camel spin",
            "Sit spin with only one change of foot",
        ],
    ),
    short_program(
        "senior",
        "ladies",
        axel=["2A", "3A"],
        solo_jump={"rotations": [3]},
        patterns=["double+triple", "triple+triple"],
        flying=ANY_FLYING_SPIN,
        single_position=spin_requirement(
            "single_pos",
            "spin in one position without change of foot (layback, sit or camel)",
            "LSp",
            "SSp",
            "CSp",
        ),
        elements=[
            "Double or triple Axel",
            "Triple jump",
            "Jump combination: a double and a triple, or two triples",
            "Flying spin, landing in a different position from the spin in one position",
            "Layback/sideways leaning, sit or camel spin without change of foot",
        ],
    ),
    short_program(
        "senior",
        "men",
        axel=["2A", "3A"],
        solo_jump={"rotations": [3, 4]},
        patterns=["double+triple", "triple+triple", "quad+double", "quad+triple"],
        flying=ANY_FLYING_SPIN,
        single_position=spin_requirement(
            "single_pos",
            "spin in one position with one change of foot (camel or sit)",
            "CCSp",
            "CSSp",
        ),
        elements=[
            "Double or triple Axel",
            "Triple or quadruple jump",
            "Jump combination: a double and a triple, two triples, or a quad and a double or triple",
            "Flying spin, landing in a different position from the spin in one position",
            "Camel or sit spin with only one change of foot",
        ],
    ),
    free_skate("junior", "ladies"),
    free_skate("junior", "men"),
    free_skate("senior", "ladies"),
    free_skate("senior", "men"),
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
        "version": SINGLES_DOCUMENT_VERSION,
        "status": PROFILE_STATUS_OFFICIAL,
        "sovTableId": SOV_ID,
        "season": SEASON,
        "source": f"{RULEBOOK.format(rule=611 if seg == 'short' else 612)}; {HANDBOOK}; {SOV_COMM}",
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
        "spins": entry["spins"],
        "sequences": entry["sequences"],
    }
    for key in ("notPermitted", "requiredElements", "wellBalanced"):
        if entry.get(key):
            out[key] = entry[key]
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
