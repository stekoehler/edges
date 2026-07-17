import json

from paths import CATALOGUES

# From ISU Technical Panel Handbook Single Skating 2025-26 (verified).
# Two families: TURNS (one-foot or defining) and STEPS (connecting/two-foot).
# 'difficult' flag = counts toward step-sequence complexity/level. This is the field the
# compliance checker reads. Difficult turns (singles): rocker, counter, bracket, twizzle, loop.
# Choctaw is the difficult STEP. Three-turn and mohawk are turns/steps but NOT difficult.

SOURCE = {
    "handbook": "ISU Technical Panel Handbook Single Skating 2025-26",
    "validSeason": "2025-26",
    "note": "Turns/steps are the glossary building blocks of step sequences; individually unscored. 'difficult' drives StSq level. Edge model: O=outside, I=inside, F=forward, B=back. A turn's exit edge is the entry edge of the next turn."
}

# code, name, family, difficult?, changesFoot, changesDirection, changesEdge, notes
TURNS = [
  ("3T","Three turn","turn",False,False,True,True,"One foot, one lobe. Entry & exit edges are OPPOSITE (O->I or I->O). Not difficult."),
  ("Br","Bracket","turn",True,False,True,True,"One foot, one lobe, turned against the curve. Entry & exit edges OPPOSITE. Difficult."),
  ("Ro","Rocker","turn",True,False,True,False,"One foot, TWO lobes. Entry & exit edge SAME (O->O or I->I). Difficult; easily confused with counter."),
  ("Co","Counter","turn",True,False,True,False,"One foot, two lobes, turned against new curve. Entry & exit edge SAME. Difficult."),
  ("Lo","Loop","turn",True,False,False,False,"Small one-foot loop on a single edge, no change of edge or direction of travel around the loop. Difficult."),
  ("Tw","Twizzle","turn",True,False,True,False,"Traveling multi-rotational turn on one foot. Difficult; counted with rotation count."),
]

STEPS = [
  ("ChO","Choctaw (outside)","step",True,True,True,True,"Two-foot: changes foot AND edge AND lobe. Difficult step. Two-foot equivalent of rocker/counter."),
  ("Mo","Mohawk","step",False,True,True,False,"Two-foot, change of foot & direction, edge character maintained. NOT difficult (open/inside mohawk). Two-foot equivalent of three/bracket."),
  ("Ch","Chasse","step",False,True,False,False,"Simple two-foot connecting step. Not difficult."),
  ("Toe","Toe step","step",False,False,False,False,"Toe-pick step. Not difficult; connective."),
  ("CoE","Change of edge","step",False,False,False,True,"Edge change on one foot without a turn. Not difficult by itself."),
  ("CrR","Cross roll","step",False,False,True,False,"Rolling step crossing the tracing. Not difficult."),
]

def edge_note(t):
    return t

def build():
    cat = {"$schema":"https://chorecode.org/schema/v0.2/turns.schema.json",
           "catalogueVersion":"0.2","source":SOURCE,"turns":[],"steps":[]}
    for code,name,fam,diff,cf,cd,ce,note in TURNS:
        cat["turns"].append({"code":code,"name":name,"family":fam,"difficult":diff,
            "changesFoot":cf,"changesDirection":cd,"changesEdge":ce,"notes":note})
    for code,name,fam,diff,cf,cd,ce,note in STEPS:
        cat["steps"].append({"code":code,"name":name,"family":fam,"difficult":diff,
            "changesFoot":cf,"changesDirection":cd,"changesEdge":ce,"notes":note})
    # embed the StSq level-determining rules AS DATA so the checker reads them, not hardcodes them
    cat["stepSequenceRules"] = {
        "difficultTurns": ["Ro","Co","Br","Tw","Lo"],
        "difficultSteps": ["ChO"],
        "minDifficultForFullLevel": 11,
        "distributionRule": "Turns/steps distributed throughout; long empty sections cap level at Basic.",
        "cleanEdgeRule": "Jumped/scraped turns are not counted.",
        "level4DirectionRule": "Level 4 requires the difficult turns in BOTH rotational directions (>=5 types both ways, per common calling).",
        "note": "These are the inputs a compliance checker uses to assign StSqB..StSq4; base values live in the element catalogue."
    }
    return cat

cat = build()
json.dump(cat, open(CATALOGUES / "catalogue.turns-steps.2025-26.json","w"), indent=2, ensure_ascii=False)
print(f"turns: {len(cat['turns'])} ({sum(t['difficult'] for t in cat['turns'])} difficult)")
print(f"steps: {len(cat['steps'])} ({sum(s['difficult'] for s in cat['steps'])} difficult)")
print("difficult turns:", cat['stepSequenceRules']['difficultTurns'])
