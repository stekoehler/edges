# Compliance acceptance — profile sign-off

*Per-profile checklist for maintainer sign-off. Parallel to `docs/MATERIAL_ACCEPTANCE.md` for themes.*

Machine-readable sign-off lives on the profile `review` block (see `docs/COMPLIANCE_PLAN.md` §3.1.3).
This doc is the human procedure until the Settings Compliance inspector ships (WP-G4).

---

## Sign-off procedure (each profile)

1. Open handbook citation in profile `source`
2. Walk dimension tabs (Duration, Jumps, Spins, Sequences, Elements, Not permitted)
3. Run gold fixtures: **legal** program must pass; **adversarial** must fail with expected messages
4. Record `review.status: signed_off`, `fixtureIds`, `notes`
5. Tick checkbox below

---

## Profile checklist

| Profile id | Season | Segment | Signed off | Fixture ids | Notes |
|------------|--------|---------|------------|-------------|-------|
| `isu.singles.2025-26.junior.ladies.sp` | 2025-26 | SP | ☐ | | Reference JL SP |
| `isu.singles.2026-27.junior.ladies.sp` | 2026-27 | SP | ☐ | | |
| `isu.singles.2026-27.junior.men.sp` | 2026-27 | SP | ☐ | | |
| `isu.singles.2026-27.senior.ladies.sp` | 2026-27 | SP | ☐ | | |
| `isu.singles.2026-27.senior.men.sp` | 2026-27 | SP | ☐ | | |
| `isu.singles.2026-27.junior.ladies.fs` | 2026-27 | FS | ☐ | | |
| `isu.singles.2026-27.junior.men.fs` | 2026-27 | FS | ☐ | | |
| `isu.singles.2026-27.senior.ladies.fs` | 2026-27 | FS | ☐ | | |
| `isu.singles.2026-27.senior.men.fs` | 2026-27 | FS | ☐ | | |
| `isu.pairs.2026-27.*` | 2026-27 | * | ☐ | | Pairs set — 6 profiles |
| `isu.singles.2026-27.*.novice.*` | 2026-27 | * | ☐ | | Novice set — 8 profiles |

Expand rows as profiles accrete. Pending profiles must not be marked `official` in coach-facing copy without a sign-off row.

---

## Overlay constraint kinds (coach marginal rules)

Sign off separately when each kind ships (WP-G1+):

| Kind | Shipped | Gold fixture |
|------|---------|--------------|
| `spin.noFeatures` | ☐ | |
| `element.forbiddenTypes` | ☐ | |
| `jump.maxRevolution` | ☐ | |

See `docs/COMPLIANCE_PLAN.md` §1.4 for full vocabulary roadmap.
