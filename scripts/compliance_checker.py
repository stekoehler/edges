import copy
import json
import sys

from paths import BROKEN_FIXTURES, CATALOGUES, FIXTURES, PROFILES

elcat = json.load(open(CATALOGUES / "catalogue.elements.2025-26.json"))
JUMP = {j["code"]: j for j in elcat["jumps"]}

def strip_signs(code):
    for s in ("<<","<","e","!","q"):
        code = code.replace(s,"")
    return code

def jump_revs(code):
    code = strip_signs(code)
    return JUMP.get(code,{}).get("revolutions")

def is_axel(code):
    return strip_signs(code).endswith("A")

def check(doc, profile):
    findings = []
    def ok(msg):   findings.append(("PASS", msg))
    def err(msg):  findings.append(("FAIL", msg))
    def warn(msg): findings.append(("WARN", msg))

    els = [e for e in doc["events"] if e["kind"]=="element"]
    by_type = {}
    for e in els:
        by_type.setdefault(e["element"].get("type","?"), []).append(e["element"]["code"])

    # ---- duration ----
    d = doc["music"]["durationSec"]; tgt=profile["durationSec"]
    if abs(d - tgt["target"]) <= tgt["toleranceSec"]:
        ok(f"Duration {d}s within {tgt['target']}±{tgt['toleranceSec']}s.")
    else:
        err(f"Duration {d}s outside {tgt['target']}±{tgt['toleranceSec']}s.")

    # ---- jumps: passes, axel, solo non-axel, combination ----
    jp = profile["jumps"]
    jump_passes = [e for e in els if e["element"]["type"] in ("jump","jump_combo","jump_sequence")]
    if len(jump_passes) == jp["passes"]:
        ok(f"{len(jump_passes)} jumping passes (need {jp['passes']}).")
    else:
        err(f"{len(jump_passes)} jumping passes; profile requires {jp['passes']}.")

    # required axel
    solo_jumps = [e["element"]["code"] for e in els if e["element"]["type"]=="jump"]
    axels = [c for c in solo_jumps if is_axel(c)]
    req = jp["requiredAxel"]["code"]
    if any(strip_signs(c)==req for c in axels):
        ok(f"Required {req} present.")
    elif axels:
        err(f"Axel present ({axels}) but profile requires exactly {req}.")
    else:
        err(f"Required {req} missing.")

    # solo non-axel jump
    non_axel = [c for c in solo_jumps if not is_axel(c)]
    if non_axel:
        ok(f"Solo non-Axel jump present ({non_axel}).")
    else:
        err("No solo non-Axel jump.")

    # combination
    combos = [e["element"]["code"] for e in els if e["element"]["type"] in ("jump_combo","jump_sequence")]
    if len(combos) == jp["combination"]["count"]:
        ok(f"{len(combos)} combination/sequence ({combos}).")
    else:
        err(f"{len(combos)} combination(s); profile requires {jp['combination']['count']}.")

    # ---- spins ----
    sp = profile["spins"]
    spin_codes = [e["element"]["code"] for e in els if e["element"]["type"]=="spin"]
    if len(spin_codes) == sp["count"]:
        ok(f"{len(spin_codes)} spins (need {sp['count']}).")
    else:
        err(f"{len(spin_codes)} spins; profile requires {sp['count']}.")

    import re
    def abbrev(c): return re.sub(r'[B1234]$','',c)
    abbrevs = [abbrev(c) for c in spin_codes]
    if len(set(abbrevs)) == len(abbrevs):
        ok(f"Spins are distinct types ({abbrevs}).")
    else:
        err(f"Spins not all distinct: {abbrevs}.")

    flying = [c for c in spin_codes if c.startswith("F")]
    if flying:
        ok("Flying spin present.")
    else:
        err("Flying spin required but missing.")

    cfc = [c for c in spin_codes if "Co" in c]
    if cfc:
        ok("Combination spin present.")
    else:
        err("Combination spin required but missing.")

    # ---- step sequence ----
    steps = [e["element"]["code"] for e in els if e["element"]["type"]=="step_sequence"]
    if steps:
        ok(f"Step sequence present ({steps}).")
    else:
        err("Step sequence missing.")

    # ---- forbidden elements ----
    if profile.get("notPermitted",{}).get("choreoSequence"):
        cq = [e for e in els if e["element"]["type"]=="choreo_sequence"]
        if cq: err(f"Choreographic sequence present ({[e['element']['code'] for e in cq]}) — NOT permitted in SP (free skate element).")
        else: ok("No choreographic sequence (correct for SP).")

    return findings

def run(path, label):
    doc = json.load(open(path))
    profile = json.load(open(PROFILES / "profile.junior-ladies-sp.json"))
    print(f"\n=== COMPLIANCE: {label} vs {profile['profileId']} ===")
    findings = check(doc, profile)
    fails = sum(1 for s,_ in findings if s=="FAIL")
    for status,msg in findings:
        mark = {"PASS":" ok ","FAIL":"FAIL","WARN":"warn"}[status]
        print(f"  [{mark}] {msg}")
    print(f"  ---- {'COMPLIANT' if fails==0 else f'NON-COMPLIANT ({fails} violation(s))'} ----")
    return fails

if __name__ == "__main__":
    run(FIXTURES / "example.junior-ladies-sp.json", "reference program")

    # ---- adversarial tests: prove it CATCHES violations, not just passes clean ones ----
    base = json.load(open(FIXTURES / "example.junior-ladies-sp.json"))

    # BROKEN 1: single Axel instead of double (classic junior invalidation)
    b1 = copy.deepcopy(base)
    for e in b1["events"]:
        if e.get("element",{}).get("code")=="2A": e["element"]["code"]="1A"
    broken1 = BROKEN_FIXTURES / "broken-single-axel.json"
    json.dump(b1, open(broken1,"w"))

    # BROKEN 2: illegal choreo sequence added (free-skate element in a SP), and a spin removed
    b2 = copy.deepcopy(base)
    b2["events"].append({"id":"cq","kind":"element","time":{"startSec":140},
        "element":{"code":"ChSq1","type":"choreo_sequence"}})
    b2["events"] = [e for e in b2["events"] if e.get("element",{}).get("code")!="LSp4"]
    broken2 = BROKEN_FIXTURES / "broken-choreo-seq-missing-spin.json"
    json.dump(b2, open(broken2,"w"))

    # BROKEN 3: two identical spins (not distinct) + duration way too long
    b3 = copy.deepcopy(base)
    for e in b3["events"]:
        if e.get("element",{}).get("code")=="LSp4": e["element"]["code"]="FSSp4"  # dup of the flying sit
    b3["music"]["durationSec"] = 205
    broken3 = BROKEN_FIXTURES / "broken-duplicate-spin-overlong.json"
    json.dump(b3, open(broken3,"w"))

    run(broken1, "BROKEN: single axel")
    run(broken2, "BROKEN: illegal choreo seq + missing spin")
    run(broken3, "BROKEN: duplicate spin + overlong")
