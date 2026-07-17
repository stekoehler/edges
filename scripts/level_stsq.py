import json

from paths import CATALOGUES

turns = json.load(open(CATALOGUES / "catalogue.turns-steps.2025-26.json"))
DIFF_TURN = set(turns["stepSequenceRules"]["difficultTurns"])
DIFF_STEP = set(turns["stepSequenceRules"]["difficultSteps"])
MIN = turns["stepSequenceRules"]["minDifficultForFullLevel"]

# A notated step sequence: each entry = (turn/step code, foot, entry_edge, direction CCW/CW)
# This is what StSq3 in the example ACTUALLY contains once decomposed into the vocabulary.
seq = [
  ("Br","L","FO","CCW"), ("Ro","L","BO","CCW"), ("Co","R","BI","CW"),
  ("Tw","R","FI","CW"),  ("Lo","L","BO","CCW"), ("ChO","R","BI","CCW"),
  ("Mo","L","FI","CW"),  ("Br","R","FO","CW"),  ("Co","L","BO","CCW"),
  ("Tw","L","FI","CCW"), ("Ro","R","BI","CW"),  ("Lo","R","FO","CW"),
  ("3T","L","FO","CCW"),
]

def assess(seq):
    difficult = [s for s in seq if s[0] in DIFF_TURN or s[0] in DIFF_STEP]
    types = set(s[0] for s in difficult)
    # directional variety of difficult turns (needed for L4)
    by_dir = {"CCW":set(),"CW":set()}
    for code,foot,edge,d in difficult:
        if code in DIFF_TURN: by_dir[d].add(code)
    both_dirs = by_dir["CCW"] & by_dir["CW"]
    n = len(difficult)
    # simplified level heuristic mirroring handbook thresholds
    if n < 5: level="B"
    elif n < 8: level="2"
    elif n < MIN: level="3"
    else:
        level = "4" if len(both_dirs)>=1 and len(types)>=5 else "3"
    return n, types, both_dirs, level

n, types, both, level = assess(seq)
print(f"difficult turns/steps: {n}  (need >= {MIN} for full level)")
print(f"distinct difficult types: {sorted(types)}")
print(f"difficult turn types done in BOTH directions: {sorted(both)}")
print(f"=> assigned level: StSq{level}")

# cross-check against the element catalogue base value
elcat = json.load(open(CATALOGUES / "catalogue.elements.2025-26.json"))
stsq = next(s for s in elcat["sequences"] if s["code"]=="StSq")
print(f"=> base value from element catalogue: {stsq['levels'][level]}")
print()
print("This is why turns-before-checker: the level is DERIVED from the notated components,")
print("not asserted. Change one turn and the level (and score) recompute.")
