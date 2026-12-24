import json

from paths import CATALOGUES

# Base values transcribed from ISU Communication 2707 (2025-26), verified against the fetched PDF.
# Only the clean (no error-sign) base value per element is stored here. Error variants (<, <<, e, q, !)
# are DERIVED by the scoring engine from the rules, not enumerated — keeping the catalogue finite.

SOURCE = {
    "sovEdition": "isu.2707.2025-26",
    "communication": "ISU Communication No. 2707",
    "validAsOf": "2025-07-01",
    "replaces": "ISU Communication No. 2656",
    "discipline": "singles_pairs",
    "note": "Base values are the clean (no error sign) values. Error-sign variants and combination totals are derived by the engine per ISU rules."
}

# ---- JUMPS: code -> (base value, revolutions, takeoff, edge-jump?) ----
# takeoff: toe = toe-pick assisted, edge = edge jump. 'A' = Axel (forward takeoff).
JUMPS = {
    # singles/pairs jump base values, clean
    "1T": (0.40,1,"toe"), "1S": (0.40,1,"edge"), "1Lo": (0.50,1,"edge"),
    "1Eu": (0.50,1,"edge"), "1F": (0.50,1,"toe"), "1Lz": (0.60,1,"toe"), "1A": (1.10,1,"edge_axel"),
    "2T": (1.30,2,"toe"), "2S": (1.30,2,"edge"), "2Lo": (1.70,2,"edge"),
    "2F": (1.80,2,"toe"), "2Lz": (2.10,2,"toe"), "2A": (3.30,2,"edge_axel"),
    "3T": (4.20,3,"toe"), "3S": (4.30,3,"edge"), "3Lo": (4.90,3,"edge"),
    "3F": (5.30,3,"toe"), "3Lz": (5.90,3,"toe"), "3A": (8.00,3,"edge_axel"),
    "4T": (9.50,4,"toe"), "4S": (9.70,4,"edge"), "4Lo": (10.50,4,"edge"),
    "4F": (11.00,4,"toe"), "4Lz": (11.50,4,"toe"), "4A": (12.50,4,"edge_axel"),
    "5T": (14.00,5,"toe"), "5S": (14.00,5,"edge"), "5Lo": (14.00,5,"edge"),
    "5F": (14.00,5,"toe"), "5Lz": (14.00,5,"toe"),
}
JUMP_NAMES = {"T":"Toe Loop","S":"Salchow","Lo":"Loop","Eu":"Euler","F":"Flip","Lz":"Lutz","A":"Axel"}
EDGE_ERROR_JUMPS = {"F","Lz"}  # jumps that can carry 'e'/'!' wrong-edge signs

# ---- SPINS: code -> base value, clean (Base/1/2/3/4 levels) ----
SPINS = {
 "USp":  {"B":1.00,"1":1.20,"2":1.50,"3":1.90,"4":2.40, "name":"Upright spin, one position, no change of foot"},
 "LSp":  {"B":1.20,"1":1.50,"2":1.90,"3":2.40,"4":2.70, "name":"Layback spin, one position, no change of foot"},
 "CSp":  {"B":1.10,"1":1.40,"2":1.80,"3":2.30,"4":2.60, "name":"Camel spin, one position, no change of foot"},
 "SSp":  {"B":1.10,"1":1.30,"2":1.60,"3":2.10,"4":2.50, "name":"Sit spin, one position, no change of foot"},
 "FUSp": {"B":1.50,"1":1.70,"2":2.00,"3":2.40,"4":2.90, "name":"Flying upright spin"},
 "FLSp": {"B":1.70,"1":2.00,"2":2.40,"3":2.90,"4":3.20, "name":"Flying layback spin"},
 "FCSp": {"B":1.60,"1":1.90,"2":2.30,"3":2.80,"4":3.20, "name":"Flying camel spin"},
 "FSSp": {"B":1.70,"1":2.00,"2":2.30,"3":2.60,"4":3.00, "name":"Flying sit spin"},
 "CUSp": {"B":1.50,"1":1.70,"2":2.00,"3":2.40,"4":2.90, "name":"Upright spin, change of foot"},
 "FCUSp":{"B":1.50,"1":1.70,"2":2.00,"3":2.40,"4":2.90, "name":"Flying upright spin, change of foot"},
 "CLSp": {"B":1.70,"1":2.00,"2":2.40,"3":2.90,"4":3.20, "name":"Layback spin, change of foot"},
 "FCLSp":{"B":1.70,"1":2.00,"2":2.40,"3":2.90,"4":3.20, "name":"Flying layback spin, change of foot"},
 "CCSp": {"B":1.70,"1":2.00,"2":2.30,"3":2.80,"4":3.20, "name":"Camel spin, change of foot"},
 "FCCSp":{"B":1.70,"1":2.00,"2":2.30,"3":2.80,"4":3.20, "name":"Flying camel spin, change of foot"},
 "CSSp": {"B":1.60,"1":1.90,"2":2.30,"3":2.60,"4":3.00, "name":"Sit spin, change of foot"},
 "FCSSp":{"B":1.60,"1":1.90,"2":2.30,"3":2.60,"4":3.00, "name":"Flying sit spin, change of foot"},
 "CoSp": {"B":1.50,"1":1.70,"2":2.00,"3":2.50,"4":3.00, "name":"Spin combination, change of position, no change of foot"},
 "FCoSp":{"B":1.50,"1":1.70,"2":2.00,"3":2.50,"4":3.00, "name":"Flying spin combination, change of position, no change of foot"},
 "CCoSp":{"B":1.70,"1":2.00,"2":2.50,"3":3.00,"4":3.50, "name":"Spin combination, change of position and change of foot"},
 "FCCoSp":{"B":1.70,"1":2.00,"2":2.50,"3":3.00,"4":3.50,"name":"Flying spin combination, change of position and change of foot"},
}

# ---- STEP / CHOREO SEQUENCES ----
SEQUENCES = {
 "StSq": {"B":1.50,"1":1.80,"2":2.60,"3":3.30,"4":3.90, "name":"Step sequence"},
 "ChSq": {"1":3.00, "goeStep":0.5, "name":"Choreographic sequence (fixed value, GOE ±0.50 per step)"},
}

def build():
    cat = {"$schema":"https://chorecode.org/schema/v0.2/catalogue.schema.json",
           "catalogueVersion":"0.2","source":SOURCE,"jumps":[],"spins":[],"sequences":[]}
    for code,(bv,rev,tk) in JUMPS.items():
        # name from letter suffix
        suffix = code[1:]
        cat["jumps"].append({
            "code":code,"name":f"{'Single Double Triple Quad Quint'.split()[rev-1]} {JUMP_NAMES[suffix]}",
            "baseValue":bv,"revolutions":rev,"takeoff":tk,
            "edgeError": suffix in EDGE_ERROR_JUMPS
        })
    for code,d in SPINS.items():
        levels={k:v for k,v in d.items() if k in ("B","1","2","3","4")}
        cat["spins"].append({"code":code,"name":d["name"],"levels":levels})
    for code,d in SEQUENCES.items():
        levels={k:v for k,v in d.items() if k in ("B","1","2","3","4")}
        entry={"code":code,"name":d["name"],"levels":levels}
        if "goeStep" in d: entry["goeStep"]=d["goeStep"]
        cat["sequences"].append(entry)
    return cat

cat = build()
json.dump(cat, open(CATALOGUES / "catalogue.elements.2025-26.json","w"), indent=2, ensure_ascii=False)
print(f"jumps: {len(cat['jumps'])}  spins: {len(cat['spins'])} (x5 levels)  sequences: {len(cat['sequences'])}")
