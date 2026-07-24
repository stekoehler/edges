# Ice coverage & stretch (Composition planning metric)

**Status:** v1 shipped (heatmap + constraints + schema snapshot); v2 lasso + v3b placement optimizer filed.  
**Not:** a judge PCS score — a **planning signal** for how fully and evenly the program uses the sheet.

## Why this exists

ISU **Composition** (PCS) rewards intelligent use of the rink — depth, width, direction changes, not camping in one patch. Coaches feel this intuitively; EDGES approximates it from the program document once blade paths and element placements exist.

| Thing | Role |
|-------|------|
| `athlete.pcsBaseline.composition` | Observed / assumed judge floor (optimizer risk budget) |
| **Ice coverage metric** | *Planned* spatial use of this program document |
| `athlete.planning.minStretchIndex` | Coach floor — flags / filters programs (v3a) |
| Future video trace | Ground truth from performance |

We never auto-write PCS from coverage. We show **hints** next to Composition in the PCS tab.

---

## Compute model (steps 1–5 — shipped)

### 1. Blade corridor

- **Blade width** `w = 1.5 m` (effective tracing width; configurable later).
- Rasterise 60×30 m into **0.5 m** cells.
- Stamp a disc of radius `w/2` per trajectory sample, accumulating **dwell seconds**.

Equivalent to sweeping a 1.5 m brush along paths — deterministic “lasso” without manual drawing.

Grid row 0 = rink **y = −15** (south); SVG **y** grows downward, so the heatmap flips rows at render (`toSheetPx` convention in `sheet-geometry.ts`).

### 2. Trajectory samples

| Source | Dwell |
|--------|-------|
| Element anchor | `durationSec` at exit/entry |
| `pathConnectorClip` legs | Sampled Bézier, scaled to `clip.dur` |
| Orphan `pathCurve` | `length / glideSpeed` |

**Code:** `collectTrajectorySamples()` · depends on `pathTimeline.ts` clips

### 3. Area coverage

| Metric | Meaning |
|--------|---------|
| **Touch fraction** | % of rink cells ever visited |
| **Weighted fraction** | Dwell per m² vs nominal busy program (~60 s reference) |

**UI:** PCS tab stats · **v1:** teal heatmap overlay (`IceCoverageHeatmap.svelte`)

### 4. Eight-zone balance

4 columns along long axis × top/bottom → **TL, TML, TMR, TR, BL, BML, BMR, BR**.

- **Zone time** — dwell share per zone (sums to 100%).
- **Balance score** — normalised Shannon entropy (1 = even, 0 = camping).
- **Long-axis note** — warns if either end pair (TL+BL or TR+BR) &lt; 8% combined.

**UI:** zone bars in PCS tab · dashed zone grid on heatmap overlay

### 5. Stretch index

```
stretchIndex = round(100 × (0.55 × weightedFraction + 0.45 × balanceScore))
```

Planning number 0–100 — **assumption-tier** coefficients; tune with coach review.

**Persisted:** `program.meta.analytics.iceCoverage` on place, path save, timeline move, rink drag end, delete/duplicate/paste (`syncProgramIceCoverage()`). Cleared when program has no events.

**Engine id:** `iceCoverage/v1` · Python parity: `scripts/ice_coverage_parity_test.py`

---

## v1 — Rink heatmap overlay (shipped)

### Behaviour

- **Settings → Personalization → Heatmap settings → “Show coverage heatmap on rink”**
  (`studioConfig.showIceCoverageHeatmap`, local pref `edges.studio.prefs.v2`).
- **Stretch floors** — min stretch / min zone % steppers on the same Personalization section (gated by
  consent); path & roster defaults (glide speed, success rate) on **Context → Athlete** tab.
- Renders between `RinkSheet` and `ProgramMap` — does not intercept pointer events.
- Cell opacity scales with normalised dwell (teal, max ~50% opacity).
- Faint dashed **8-zone grid** lines at x ∈ {−15, 0, 15} m and y = 0.

### Acceptance

- Toggle on/off without reload; updates when events or paths change.
- Empty / no-path program → no overlay (compute returns null).

### Files

- `app/src/lib/components/studio/IceCoverageHeatmap.svelte`
- `app/src/lib/components/studio/RinkStage.svelte`
- `app/src/lib/studio/studioConfig.ts`

---

## v2 — Freehand lasso intent (filed)

Coach-drawn polygon stored as `program.coverageIntent`:

```json
"coverageIntent": {
  "kind": "polygon",
  "points": [{"x": -20, "y": 8}, "..."],
  "bladeWidthM": 1.5
}
```

**Use:** compare *intended* vs *planned* coverage (diff heatmap). Optional when paths are incomplete.

**Not built** — needs draw tool + schema extension + export projection.

---

## v3 — Stretch constraints (shipped v3a; v3b filed)

### v3a — Constraint checking (shipped)

Athlete profile fields (`athlete.planning`):

| Field | Default | Effect |
|-------|---------|--------|
| `minStretchIndex` | `0` (off) | PCS tab flags if program `stretchIndex` below floor |
| `minZoneFraction` | `0` (off) | Flags any **visited** zone below floor (e.g. 0.05 = 5%) |

**Functions:** `meetsStretchConstraints()` · failures listed in PCS tab (red).

**Does not** block editing — advisory only. Pair with heatmap to fix sparse zones.

### v3b — Optimizer placement search (filed)

Current `optimizer.py` picks **elements only** (EV from roster), not ice positions.

**Next step when building:**

1. Candidate generator places elements + paths on a grid respecting physics hints.
2. Score = `EV × landRate` + `λ × stretchIndex` (or hard reject below `minStretchIndex`).
3. Compliance checker still disposes — optimizer proposes, engine validates.

**Dependency:** richer path coverage in programs + physics placement hints (north-star #2).

**Docs:** `docs/OPTIMIZER.md` (add stretch objective when v3b starts).

---

## v4 — Planned vs observed (filed)

Video homography trace → compare dwell heatmap to planned. Governance + CV; out of scope for Studio v1.

---

## Schema

```json
"meta": {
  "analytics": {
    "iceCoverage": {
      "computedAt": "2026-07-17T…",
      "touchFraction": 0.42,
      "weightedFraction": 0.38,
      "balanceScore": 0.71,
      "stretchIndex": 52,
      "pathCoverage": 0.65,
      "zoneTime": { "tl": 0.14, "tml": 0.11, "tmr": 0.12, "tr": 0.09, "bl": 0.13, "bml": 0.14, "bmr": 0.13, "br": 0.14 },
      "bladeWidthM": 1.5,
      "engine": "iceCoverage/v1"
    }
  }
}
```

Written on: new element place, path save. Read in PCS tab (live recompute) and export projections (future).

---

## Python parity

| Module | Role |
|--------|------|
| `scripts/ice_coverage.py` | Reference compute |
| `scripts/ice_coverage_parity_test.py` | CI gate vs TS on `scratch.coach-built.json` |
| `app/scripts/ice-coverage-parity.ts` | TS runner for parity |

Simplified Python path-clip extraction may diverge slightly on complex multi-leg paths — parity test guards the scratch fixture; tighten when v3b needs exact match.

---

## Open questions

1. **Pairs / dance** — hold positions, lift tracks need different footprints.
2. **Spin drift** — widen spin footprint beyond point anchor?
3. **Chapter weights** — more dwell weight during musical peaks.
4. **Coefficient tuning** — stretch formula vs coach gold programs.

---

## References

- Rink: `app/src/lib/rink/coords.ts`, `sheet-geometry.ts`
- Paths: `pathTimeline.ts`, `pathMetrics.ts`
- UI: `PcsTab.svelte`, `AthletePane.svelte` (stretch floors), Settings → Personalization (heatmap toggle)
- PCS baseline (separate): `docs/DATA_IMPORT_AND_PCS.md`
