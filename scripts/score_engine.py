import json

from paths import CATALOGUES, FIXTURES

cat = json.load(open(CATALOGUES / "catalogue.elements.2025-26.json"))
JUMP = {j["code"]: j for j in cat["jumps"]}
SPIN = {s["code"]: s for s in cat["spins"]}
SEQ  = {s["code"]: s for s in cat["sequences"]}

# --- derive error-sign base values from the clean value, per ISU 2707 rules ---
# These ratios/rules are how the engine EXTENDS a finite catalogue to every scored variant.
def jump_value(code):
    """Resolve a single jump token (may carry q/</<</e/!) to its base value."""
    sign = ""
    for s in ("<<","<"):
        if code.endswith(s): sign = s; code = code[:-len(s)]; break
    edgeflag = ""
    if code.endswith("e"): edgeflag="e"; code=code[:-1]
    elif code.endswith("!"): edgeflag="!"; code=code[:-1]
    if code.endswith("q"): code=code[:-1]  # q keeps full base value
    base = JUMP[code]["baseValue"]
    if sign == "<<":
        # downgrade: valued as the jump with one fewer revolution (per ISU), approximated via table—
        # here we use the documented rule: << takes SOV of the same jump w/ one less rotation.
        rev = JUMP[code]["revolutions"]
        if rev>1:
            lower = code.replace(str(rev), str(rev-1),1)
            return JUMP.get(lower,{}).get("baseValue",0.0)
        return 0.0
    if sign == "<":
        return round(base*0.8, 2)  # underrotated ≈ 80% (matches table within rounding)
    return base

def combo_value(code):
    """A combination/sequence '3Lz+3T' = sum of parts (jump sequence = full value in 25-26)."""
    parts = code.replace("+SEQ","").split("+")
    return round(sum(jump_value(p) for p in parts), 2)

def element_value(code):
    if code in SPIN or code[:-1] in SPIN or any(code.startswith(k) for k in SPIN):
        # spin: strip trailing level char
        for k in sorted(SPIN, key=len, reverse=True):
            if code.startswith(k):
                lvl = code[len(k):] or "B"
                return SPIN[k]["levels"].get(lvl,0.0)
    for k in SEQ:
        if code.startswith(k):
            lvl = code[len(k):] or "1"
            return SEQ[k]["levels"].get(lvl,0.0)
    if "+" in code:  return combo_value(code)
    return jump_value(code)

if __name__ == "__main__":
    # --- score the actual example program ---
    doc = json.load(open(FIXTURES / "example.junior-ladies-sp.json"))
    els = [e for e in doc["events"] if e["kind"]=="element"]
    print(f"{'CODE':<10}{'CACHED':>8}{'ENGINE':>8}   match")
    total_cached = total_engine = 0.0
    for e in els:
        code = e["element"]["code"]
        cached = e["element"].get("plannedBaseValue",0.0)
        engine = element_value(code)
        total_cached += cached; total_engine += engine
        print(f"{code:<10}{cached:>8.2f}{engine:>8.2f}   {'OK' if abs(cached-engine)<0.01 else 'DIFF'}")
    print(f"{'TOTAL':<10}{total_cached:>8.2f}{total_engine:>8.2f}")
    print()
    # prove derivation of an error-sign variant nowhere stored in the example
    for demo in ["3Lz<","3F<<","3Lz+3T","2A"]:
        print(f"  derived {demo:<9} = {element_value(demo):.2f}")
