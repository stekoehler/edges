import json
import re

from data_loader import load_elements_catalogue_for_document, load_profile_for_document
from paths import FIXTURES
from score_engine import element_value
from scoring import index_catalogue

_ref_doc = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text())
profile = load_profile_for_document(_ref_doc)
_cat = load_elements_catalogue_for_document(_ref_doc)
JUMP, _SPIN, _SEQ = index_catalogue(_cat)
athlete = json.loads((FIXTURES / "athlete.example.json").read_text())

def revs(code):
    c = re.sub(r'[<>eq!+].*','',code)
    return JUMP.get(c,{}).get("revolutions")
def is_axel(code): return code.replace("+","").startswith(("1A","2A","3A","4A")) or code[1:2]=="A"
def is_combo(code): return "+" in code

R = athlete["roster"]
def land(pool, code):
    for e in pool:
        if e["code"]==code: return e.get("successRate", e.get("landRate"))
    return 0.0

# Expected value of an element = base value * landing rate.
# (A fall/underrotation loses most of the value; landRate is the simple proxy.)
def ev(code, pool):
    return element_value(code, _ref_doc) * land(pool, code)

# --- Build the SP structure the profile demands, choosing best-EV element for each slot ---
# Junior Ladies SP slots: [2A required] [1 solo non-axel jump] [1 combination] [3 distinct spins] [1 step seq]

jumps = R["jumps"]
solo_jumps = [j for j in jumps if not is_combo(j["code"]) and not is_axel(j["code"])]
combos     = [j for j in jumps if is_combo(j["code"])]

# required axel is fixed (2A). solo non-axel: pick max EV. combination: pick max EV.
best_solo  = max(solo_jumps, key=lambda j: ev(j["code"], jumps))
best_combo = max(combos,     key=lambda j: ev(j["code"], jumps))

# spins: need 3 DISTINCT abbreviations incl a flying + a change-foot combo. Pick best-EV per requirement.
def abbrev(c): return re.sub(r'[B1234]$','',c)
spins = R["spins"]
flying = max((s for s in spins if s["code"].startswith("F")), key=lambda s: ev(s["code"], spins))
combo_spin = max((s for s in spins if "Co" in s["code"]), key=lambda s: ev(s["code"], spins))
# third spin: best remaining distinct abbrev
used = {abbrev(flying["code"]), abbrev(combo_spin["code"])}
third = max((s for s in spins if abbrev(s["code"]) not in used), key=lambda s: ev(s["code"], spins), default=None)

step = max(R["steps"], key=lambda s: ev(s["code"], R["steps"]))

chosen = ["2A", best_solo["code"], best_combo["code"],
          flying["code"], combo_spin["code"], third["code"], step["code"]]

print("=== OPTIMIZED SP (max expected value, legal) ===")
print(f"{'element':<10}{'base':>7}{'land%':>7}{'EV':>8}")
tot_base = tot_ev = 0
for c in chosen:
    pool = jumps if (revs(c) or is_combo(c)) else (R['spins'] if any(x in c for x in ['Sp','Co']) else R['steps'])
    bv = element_value(c, _ref_doc); lr = land(pool,c); e = bv*lr
    tot_base += bv; tot_ev += e
    print(f"{c:<10}{bv:>7.2f}{lr*100:>6.0f}%{e:>8.2f}")
print(f"{'TOTAL':<10}{tot_base:>7.2f}{'':>7}{tot_ev:>8.2f}")

# --- Contrast: naive base-value-max ignoring landing (what a bad optimizer would pick) ---
naive_combo = max(combos, key=lambda j: element_value(j["code"], _ref_doc))
print(f"\nNaive base-max would pick combo {naive_combo['code']} "
      f"(base {element_value(naive_combo['code'], _ref_doc):.2f}, land {naive_combo['landRate']*100:.0f}%, "
      f"EV {ev(naive_combo['code'],jumps):.2f})")
print(f"EV-optimizer picks       {best_combo['code']} "
      f"(base {element_value(best_combo['code'], _ref_doc):.2f}, land {best_combo['landRate']*100:.0f}%, "
      f"EV {ev(best_combo['code'],jumps):.2f})")
diff = ev(best_combo['code'],jumps) - ev(naive_combo['code'],jumps)
print(f"=> EV-optimizer's combo yields {diff:+.2f} MORE expected points despite lower base value.")
