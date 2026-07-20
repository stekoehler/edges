# Anchor audit — Phase 4a

*Date: 2026-07-20*  
*Input: [`app/src/lib/theme/anchors.default.json`](../app/src/lib/theme/anchors.default.json)*  
*Compare script: `app/scripts/compare-anchor-options.ts`*

---

## Executive summary (locked)

**Option D — six coach pickers.** Everything else derives in two families:

```mermaid
flowchart TB
  subgraph structural [Structural]
    surface[Ice]
    ink[Text]
    slate[Neutral]
    accent[Accent]
  end
  subgraph bladeFamily [Blade family]
    path[Blade path]
    path --> depth[depth / forest]
    path --> movement[movement / step semantic]
    path --> stepsLane[Steps lane]
    path --> theatrical[Theatrical lane]
  end
  subgraph annFamily [Annotation family]
    annotations[Annotations]
    annotations --> notesLane[Notes lane + playhead]
    annotations --> chaptersLane[Chapters lane]
  end
```

| Coach picker | Anchor key | Derives (not pickers) |
| ------------ | ---------- | --------------------- |
| Ice | `surface` | palette, frost |
| Text | `ink` | blade traces, edge |
| Neutral | `slate` | ruler/music lanes, spin semantic |
| Accent | `accent` | UI chrome, elements lane, jumps |
| **Blade path** | `path` (was `teal`) | **depth**, movement/step, steps lane, theatrical |
| **Annotations** | `annotations` (was `warm`) | notes lane, playhead, chapters, ember/coral |
| Glass | 5 opacity sliders | pane glass |

**What is depth?** The dark variant of blade path — start anchors on drawn paths, forest borders on builder chips. Coaches never see it; it tracks blade path automatically.

**Derivation rule:** `gradateOklch` — same hue as anchor, only lightness/chroma change. Chapters lane is **dark burgundy** off annotations (not purple; purple required a ~90° hue jump).

**Why steps derives from blade:** Steps timeline + rink step glyphs stay on the **same hue** as the path trace — lighter/darker/saturated siblings, not sage-lime.

---

## Measured parity at shipped defaults

Run: `cd app && npx tsx scripts/compare-anchor-options.ts`

| Token | Shipped | Option D derived | Δ RGB |
| ----- | ------- | ---------------- | ----- |
| path / teal | `#04bfad` | picker (exact) | 0 |
| depth / forest | `#01403a` | `#024039` | 1.4 |
| movement / sage | `#bfcc76` | `#bfca77` | 2.2 |
| steps lane | `#7fa318` | `#7fa217` | 1.4 |
| notes lane | `#e85d4a` | `#e76252` | 9.5 |
| chapters | `#6b5b95` | `#6c5796` | 4.2 |

All sub-10 RGB distance except notes lane (~9.5) — acceptable for a refreshed derivation pass.

### Derivation formulas (`deriveTheme.ts`)

**Rule: `gradateOklch` only — no hue rotation within a family.**

```typescript
// Blade family (from path)
depth          = gradateOklch(path, { l: -0.39, c: -0.07 })
movement       = gradateOklch(path, { l: 0.06, c: -0.025 })
stepsLane      = gradateOklch(path, { l: -0.1, c: 0.035 })
theatricalLane = gradateOklch(path, { l: -0.055, c: -0.008 })

// Annotation family (from annotations)
notesLane      = gradateOklch(annotations, { l: 0.055, c: 0.018 })
chaptersLane   = gradateOklch(annotations, { l: -0.14, c: -0.04 })  // burgundy, not purple
```

---

## Rejected options

| Option | Pickers | Why rejected |
| ------ | ------- | ------------ |
| Baseline | 9 | `teal`, `depth`, `movement`, `chapters` are derivable |
| A | 7 | Path from accent — Δ66 RGB, accent-coupled |
| B | 8 | Stopped at path+depth; movement/chapters still redundant |
| C | 9 | Relabel only |

---

## Token usage (unchanged — CSS aliases stay)

Components keep `--accent-teal`, `--accent-forest`, `--accent-sage`, `--accent-coral` as **output** tokens. Anchor config shrinks; no component churn in Phase 4b.

| Output token | Source in Option D |
| ------------ | ------------------- |
| `--accent-teal` | `path` |
| `--accent-forest` | `depth` ← path |
| `--accent-sage` / `--step` | `movement` ← path |
| `--accent-coral` / `--ember` | `annotations` |
| `--track-chapters` | `chaptersLane` ← annotations |

---

## Appearance UI (Phase 4b)

| Block | Controls |
| ----- | -------- |
| Ice & text | Ice, Text, Neutral |
| Program | Accent, **Blade path**, **Annotations** |
| Glass | 5 sliders |
| Actions | Reset |

**6 color pickers + 5 glass sliders.**

---

## Sign-off

- [x] Stefan — Option D model (blade family + annotation family)
- [x] `anchors.default.json` v3 + `deriveTheme.ts` refactor
- [x] Re-baseline `theme-baseline.json`
- [ ] Phase 4b runtime + Appearance UI
