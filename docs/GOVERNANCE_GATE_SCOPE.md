# Governance Gate — Implementation Scope (v1)

*Roadmap #3, prerequisite to any personalized/import feature. Enforced by the data model, not
documented (D14). Test: a well-meaning developer under deadline CANNOT accidentally ship the
harmful version.*

## The model (user-locked, 2026-07-18) — simple, binary, per-athlete
A coach manages a roster of athletes. **Consent is per-athlete and binary, and it gates
PERSONALIZATION, not capability.**

- **No consent** → the coach can still use the tool as a **program construction** tool: build a layout,
  score it, check compliance. None of that touches a real person's data — it's elements + rules,
  true for anyone.
- **Documented consent** → all **personalized** features unlock for that athlete: real roster
  land-rates, optimizer, trajectory, imported competition history.

### The line that defines "personalized": program vs. person
- **NOT personal data (always available):** the program document itself — elements, codes, base values,
  compliance verdict, generic scoring. A 3Lz+3T is worth 10.10 for anyone.
- **IS personal data (consent-gated):** anything tied to a specific athlete's real history or future —
  land rates / outcome distributions, expected GOE from their protocols, PCS baseline, the optimizer
  and trajectory (which use those), and any imported competition data about them.

This means governance is NOT a wall in front of the app — it's a wall in front of one drawer
(personalization). The default build-and-score experience is unblocked and frictionless.

## Consent record (v1: attestation checkbox, but LOGGED)
Per-athlete confirmation, coach-attested — BUT it writes a timestamped record, not just a boolean.
The record is the point: the later milestone deepens it; a bare boolean gives nothing to build on.

```jsonc
"provenance": {
  "consent": {
    "status": "granted" | "none",          // binary gate
    "attestation": {                         // present iff granted; the LOG
      "attestedBy": "coach-id-or-device",
      "statement": "I confirm documented consent to use <athlete>'s data as of <date>",
      "timestampUtc": "…",
      "append_only": true                    // changes create a new record, never overwrite
    }
  }
}
```
- Own athletes: coach attests once per athlete; done.
- `status: "none"` (or absent) ⇒ personalized features refuse for that athlete.

## Enforcement points

### Part 1 — the field (foundation)
- `provenance.consent.status` on every athlete profile. Absent/`none` = not granted.
- Personalized features check it; construction features do NOT (they never touch athlete data).
- Schema + loader validation (Python + TS). CI: a personalized code path with `status !== "granted"`
  must refuse.

### Part 2 — the gate (teeth)
- Tag each feature **construction** (unrestricted) or **personalized** (consent-gated). Encode the tag
  so it's explicit, not left to a caller to remember.
- Personalized feature + athlete without `status:"granted"` → **hard refuse**: return a blocked state,
  render "consent required for [athlete]", do NOT compute. No override path in code.
- First personalized consumers that inherit this gate for free: roster land-rates in Design grey-out
  detail, optimizer-in-UI, trajectory. (This is why governance precedes optimizer in the locked order.)
- CI: optimizer/trajectory + non-consented athlete → asserts refusal, not warning.

### Part 3 — import gate (why it precedes the import feature)
- Any deu-s / scoresheet import attaches an athlete profile; that profile must carry a `consent` block
  at import, defaulting to `status:"none"` unless the coach attests in the same flow.
- Imported data about a non-consented athlete can be STORED as raw record but personalized features
  stay refused until consent is attested. (Retrofitting consent onto already-imported data is the mess
  that never gets cleaned — so the gate exists BEFORE import ships.)

## Build order
1. Schema: `provenance.consent` (binary + logged attestation); required-ish (absent ⇒ none). Fixtures = own-athlete granted.
2. Loader validation + parity test (Python + TS).
3. Feature tagging: construction vs personalized; insert the gate on personalized; hard-refuse.
4. Attestation logging: append-only record on grant; surfaced in UI as a plain statement + timestamp.
5. Import gate: attach consent at import, default none; CI covers it.

## Explicitly deferred (later milestone — needs coach-workflow understanding first)
- **Substantial consent mechanism** (uploaded consent documents, federation/guardian verification,
  expiry/renewal, revocation propagation). NOT built now — building it before observing how coaches
  actually manage rosters + consent would be guessing at the workflow. The v1 attestation record is
  the seam the later version enriches, NOT replaces.
- Federation/role-verified identity. Cloud consent registry. Both later, structural.

## v1 honesty
- Self-attestation is not verification — the log provides ACCOUNTABILITY, not proof. Adequate for a
  coach managing their own roster on-device; explicitly a stepping stone.
- Grants live in the local `.edges` / profile, on device. No cloud registry in v1.
- A checkbox without the timestamped record is not the feature — it's the appearance of it.

## Ties
D14 (governance enforced by data model). `GOVERNANCE.md` (pillar). `OPTIMIZER_INPUTS.md` (the
personalized consumers this gates). Minor-athlete data throughout → foundational, not a compliance chore.
