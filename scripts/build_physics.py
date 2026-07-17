import json

from paths import CATALOGUES

# Choreographic PHYSICS metadata — Tier 1 (definitional, rule-based, high certainty).
# These are facts of each element, true for every skater. Encoded from figure-skating fundamentals,
# NOT observed. Convention: edges are (F/B forward/back)+(O/I outside/inside). Rotation direction
# assumed CCW (the common default); a RH/CW skater mirrors foot+edge. We encode for the DEFAULT
# rotation and note that mirroring is mechanical.

# --- JUMPS: the 6 standard jumps. takeoffEdge is the defining fact. ---
# For a CCW skater: takeoff foot/edge, whether toe-assisted, landing is ALWAYS RBO (right back
# outside) for CCW skaters on every standard jump — this is the single most reliable fact in the sport.
JUMP_PHYSICS = {
  "Toe Loop": {"abbr":"T","takeoffFoot":"R","takeoffEdge":"BO","toeAssist":True,  "toePickFoot":"L",
               "approach":"typically from a RFI three-turn or from backward on RBO","certainty":"high"},
  "Salchow":  {"abbr":"S","takeoffFoot":"L","takeoffEdge":"BI","toeAssist":False, "toePickFoot":None,
               "approach":"commonly entered from a LFO three-turn to LBI","certainty":"high"},
  "Loop":     {"abbr":"Lo","takeoffFoot":"R","takeoffEdge":"BO","toeAssist":False,"toePickFoot":None,
               "approach":"from backward, often after a step or landing of a prior jump (combination 2nd jump)","certainty":"high"},
  "Flip":     {"abbr":"F","takeoffFoot":"L","takeoffEdge":"BI","toeAssist":True, "toePickFoot":"R",
               "approach":"commonly from a LFO three-turn to LBI, or a mohawk","certainty":"high"},
  "Lutz":     {"abbr":"Lz","takeoffFoot":"L","takeoffEdge":"BO","toeAssist":True, "toePickFoot":"R",
               "approach":"long backward glide on LBO, usually a wide corner-to-corner diagonal","certainty":"high",
               "note":"BO takeoff is the defining trait; a LBI takeoff is the 'flutz' error (e)"},
  "Axel":     {"abbr":"A","takeoffFoot":"L","takeoffEdge":"FO","toeAssist":False,"toePickFoot":None,
               "approach":"the ONLY forward takeoff; from a LFO edge, often after back crossovers + step forward","certainty":"high",
               "note":"forward takeoff => +0.5 rotation vs its number (2A = 2.5 air revolutions)"},
}
# Universal facts (CCW default):
LANDING_ALL = {"foot":"R","edge":"BO","direction":"backward",
               "note":"Every standard single-jump landing is RBO (right back outside) for a CCW skater. This is the most reliable directional fact in figure skating and is why jump EXITS constrain the next element's entry."}

# --- COMBINATION implication (high certainty, purely mechanical) ---
COMBO_RULE = {
  "rule":"In a jump combination the 2nd jump takes off from the LANDING foot/edge of the 1st (no step between).",
  "consequence":"Because all landings are RBO, only jumps that take off from a back edge on the landing foot can follow directly: Toe Loop (RBO, toe) and Loop (RBO, edge) are the standard 2nd jumps.",
  "certainty":"high",
  "example":"3Lz+3T works because 3Lz lands RBO and 3T takes off RBO (toe). A '+3S' cannot follow directly (Salchow needs LBI) without an Euler (1Eu) as a connector."
}

# --- SPINS: entry direction facts (medium-high certainty) ---
SPIN_PHYSICS = {
  "forward_upright_camel_sit":{"entry":"typically from a forward outside edge with a back-inside 3-turn into the spin, or a step",
     "rotationalSense":"same direction as jump rotation for most skaters","certainty":"medium-high"},
  "back_spin":{"entry":"on the opposite foot, backward","certainty":"medium-high"},
  "flying_spin":{"entry":"a jump into the spin position (e.g. flying camel from a forward approach)","certainty":"high",
     "note":"the 'flying' entry is a defining, required feature"},
  "combination_change_foot":{"note":"requires a change of foot; the change constrains the exit foot","certainty":"high"},
}

# --- DIRECTIONAL CONSTRAINT MODEL (the planning-time payoff) ---
CONSTRAINT_MODEL = {
  "principle":"Every element has a required ENTRY state and produces an EXIT state. Adjacent elements must be compatible: prior.exit must connect to next.entry via a legal transition, or the transition itself is an element (step/turn).",
  "jump_exit":"All jumps exit RBO backward (CCW). => the setup for the NEXT element must begin from RBO.",
  "certainty":"high for jumps; medium for spins/steps",
  "usage":"This is what powers real-time manual planning hints ('this Lutz needs a LBO backward glide; your prior element exits RBO — you have room for crossovers to set up') and validates optimizer-generated sequences."
}

out = {
  "$schema":"https://chorecode.org/schema/v0.5/physics.schema.json",
  "metadataVersion":"0.5-physics-tier1",
  "rotationConvention":"Encoded for CCW (counter-clockwise) default rotation. RH/CW skaters mirror foot+edge mechanically — a mirror flag flips L<->R.",
  "certaintyNote":"Tier 1 definitional physics. Jumps: HIGH certainty (settled facts). Spins/steps entries: MEDIUM-HIGH. NOT observed from video — encoded from fundamentals.",
  "jumps":JUMP_PHYSICS,
  "universalLanding":LANDING_ALL,
  "combinationRule":COMBO_RULE,
  "spins":SPIN_PHYSICS,
  "constraintModel":CONSTRAINT_MODEL
}
json.dump(out, open(CATALOGUES / "metadata.physics.tier1.json","w"), indent=2, ensure_ascii=False)
print("jumps encoded:", list(JUMP_PHYSICS.keys()))
print("universal landing (CCW):", LANDING_ALL["foot"]+LANDING_ALL["edge"])
print("combination rule certainty:", COMBO_RULE["certainty"])
