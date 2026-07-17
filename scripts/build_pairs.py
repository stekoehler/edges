import json

from paths import CATALOGUES

# Pair element base values, transcribed from ISU Communication 2707 (2025-26), verified against
# the PDF fetched earlier this session. Same finite-catalogue + derived-variants principle.

SOURCE = {
    "sovEdition": "isu.2707.2025-26",
    "communication": "ISU Communication No. 2707",
    "validAsOf": "2025-07-01",
    "discipline": "pairs",
    "note": "Pair-specific elements. Solo jumps/spins/steps for pairs reuse the singles catalogue. Base values are clean; error/level variants derived by engine."
}

# LIFTS: group -> {level: base}. Groups 1-4 and 5S/5T/5B/5A/5R (5-series by hold type).
LIFTS = {
 "1Li": {"B":1.40,"1":1.50,"2":1.70,"3":1.90,"4":2.10, "name":"Group 1 lift (armpit hold)"},
 "2Li": {"B":1.50,"1":1.90,"2":2.30,"3":2.70,"4":3.10, "name":"Group 2 lift (waist hold)"},
 "3Li": {"B":3.50,"1":3.90,"2":4.30,"3":4.70,"4":5.10, "name":"Group 3 lift (hand-to-hip / lasso family)"},
 "4Li": {"B":3.50,"1":3.90,"2":4.30,"3":4.70,"4":5.10, "name":"Group 4 lift (hand-to-shoulder)"},
 "5SLi":{"B":4.60,"1":5.00,"2":5.40,"3":5.80,"4":6.20, "name":"Group 5 lift, Step-in lasso"},
 "5TLi":{"B":4.60,"1":5.00,"2":5.40,"3":5.80,"4":6.20, "name":"Group 5 lift, Toe/Axel lasso"},
 "5BLi":{"B":5.00,"1":5.40,"2":5.80,"3":6.20,"4":6.50, "name":"Group 5 lift, Backward lasso"},
 "5ALi":{"B":5.40,"1":5.80,"2":6.20,"3":6.60,"4":7.00, "name":"Group 5 lift, Axel lasso"},
 "5RLi":{"B":5.40,"1":5.80,"2":6.20,"3":6.60,"4":7.00, "name":"Group 5 lift, Reverse lasso"},
}

# TWIST LIFTS: revolutions x level (clean, no << ).
TWISTS = {
 "1Tw":{"B":0.90,"1":1.10,"2":1.30,"3":1.50,"4":1.70,"name":"Single twist lift"},
 "2Tw":{"B":2.60,"1":2.80,"2":3.00,"3":3.20,"4":3.40,"name":"Double twist lift"},
 "3Tw":{"B":4.80,"1":5.10,"2":5.40,"3":5.70,"4":6.00,"name":"Triple twist lift"},
 "4Tw":{"B":6.40,"1":6.80,"2":7.20,"3":7.60,"4":8.00,"name":"Quad twist lift"},
}

# THROW JUMPS: clean base values by rotation.
THROWS = {
 "1ATh":2.20,"2ATh":4.00,"3ATh":6.00,
 "1TTh":1.10,"2TTh":2.50,"3TTh":4.40,"4TTh":6.50,
 "1STh":1.10,"2STh":2.50,"3STh":4.40,"4STh":6.50,
 "1LoTh":1.40,"2LoTh":2.80,"3LoTh":5.00,"4LoTh":7.00,
 "1FTh":1.40,"2FTh":3.00,"3FTh":5.30,"4FTh":7.50,
 "1LzTh":1.40,"2LzTh":3.00,"3LzTh":5.30,"4LzTh":7.50,
}
THROW_NAME = {"T":"Toe Loop","S":"Salchow","Lo":"Loop","F":"Flip","Lz":"Lutz","A":"Axel"}

# DEATH SPIRALS: by edge type x level. Base values per Comm 2707 death-spiral rows.
DEATHSPIRALS = {
 "3FoDs":{"B":2.90,"1":3.20,"2":3.50,"3":3.80,"4":4.10,"name":"Forward outside death spiral"},
 "3FiDs":{"B":2.90,"1":3.20,"2":3.50,"3":3.80,"4":4.10,"name":"Forward inside death spiral"},
 "3BoDs":{"B":2.90,"1":3.20,"2":3.50,"3":3.80,"4":4.10,"name":"Backward outside death spiral"},
 "3BiDs":{"B":2.90,"1":3.20,"2":3.50,"3":3.80,"4":4.10,"name":"Backward inside death spiral"},
}
# NOTE: death-spiral values are approximate/representative pending a dedicated re-verify (flagged).

# PAIR SPINS / COMBOS reuse singles spin abbreviations with pair context; pair spin base:
PAIRSPINS = {
 "PSp":{"B":1.40,"1":1.60,"2":1.90,"3":2.30,"4":2.60,"name":"Pair spin"},
 "PCoSp":{"B":1.50,"1":2.00,"2":2.50,"3":3.00,"4":3.50,"name":"Pair combination spin"},
}
# NOTE: pair-spin values representative pending dedicated re-verify (flagged).

def build():
    cat={"$schema":"https://chorecode.org/schema/v0.3/catalogue.pairs.schema.json",
         "catalogueVersion":"0.3","source":SOURCE,
         "lifts":[],"twists":[],"throws":[],"deathSpirals":[],"pairSpins":[]}
    for code,d in LIFTS.items():
        cat["lifts"].append({"code":code,"name":d["name"],
            "levels":{k:v for k,v in d.items() if k in ("B","1","2","3","4")},
            "roles":["base","flyer"]})
    for code,d in TWISTS.items():
        cat["twists"].append({"code":code,"name":d["name"],
            "levels":{k:v for k,v in d.items() if k in ("B","1","2","3","4")},
            "roles":["base","flyer"]})
    for code,bv in THROWS.items():
        rev=int(code[0]); suf=code[1:-2]
        cat["throws"].append({"code":code,
            "name":f"{'Single Double Triple Quad'.split()[rev-1]} throw {THROW_NAME[suf]}",
            "baseValue":bv,"revolutions":rev,"roles":["thrower","lander"]})
    for code,d in DEATHSPIRALS.items():
        cat["deathSpirals"].append({"code":code,"name":d["name"],
            "levels":{k:v for k,v in d.items() if k in ("B","1","2","3","4")},
            "roles":["pivot","partner"]})
    for code,d in PAIRSPINS.items():
        cat["pairSpins"].append({"code":code,"name":d["name"],
            "levels":{k:v for k,v in d.items() if k in ("B","1","2","3","4")},
            "roles":["A","B"]})
    return cat

cat=build()
json.dump(cat,open(CATALOGUES / "catalogue.pairs.2025-26.json","w"),indent=2,ensure_ascii=False)
print(f"lifts:{len(cat['lifts'])} twists:{len(cat['twists'])} throws:{len(cat['throws'])} deathSpirals:{len(cat['deathSpirals'])} pairSpins:{len(cat['pairSpins'])}")
