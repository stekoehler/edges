# EDGES — Palette Proposals

*Six palettes as ready-to-apply theme templates. **Source of truth:**
[`app/src/lib/theme/paletteProposalTemplates.ts`](../app/src/lib/theme/paletteProposalTemplates.ts)
— wired into Appearance presets (Faithful / Adventurous groups) via `themePresets.ts`.*

*Designed against the real wiring (8 anchors → OKLCH derivation → ~150 tokens). Three
faithful-to-ice, three adventurous. `ink`/`surface` WCAG-checked (all 10–12:1). System
(warn/success) + glass left at shipped Ice defaults unless noted — `theme-derivation-test.ts`
validates derived pairs for every template.*

## Diagnostic: why the shipped Ice default may feel "not quite landing"
- `chrome` = `#007aff` is **iOS system blue** — a recognizable stock accent that reads slightly
  "default." The one loud interface color being a platform default undercuts a custom identity.
- `chrome` `#007aff` and `elements` `#4195c7` sit in the **same blue family** → the interface accent
  and the content-element color don't separate; the eye can't tell "app chrome" from "a jump." A good
  palette pulls chrome and elements apart in hue (or value), so chrome feels like the tool and elements
  feel like the content. Every proposal below does this deliberately.

---

## FAITHFUL TO ICE (cool, calm — the house style, refined)

### 1. Glacier — the Ice default, corrected
Cool blue-white, but chrome pulled off stock-iOS-blue into a deeper, custom teal-blue, and elements
made a touch greener so chrome/elements separate. The "what Ice should have been."
```json
{ "surface":"#f5fafb", "ink":"#243b4f", "slate":"#5f6b76", "elements":"#2f7fb0",
  "path":"#12b6a6", "annotations":"#c95a49", "tint":"#7aa6cf", "chrome":"#2b6ca8" }
```
Character: clean, calm, professional. The safe hero. ink/surface 11.0:1.

### 2. Aurora — cool with a green-teal lean
Pushes path/elements toward sea-green; chrome is a distinct teal so the accent reads aquatic, not
corporate-blue. Feels fresher and more "ice under northern light."
```json
{ "surface":"#f4f9fa", "ink":"#233d4a", "slate":"#5c6a70", "elements":"#3a92a8",
  "path":"#1fb58e", "annotations":"#cc5f52", "tint":"#79b0c4", "chrome":"#2e8f9c" }
```
Character: crisp, aquatic, distinctive while staying cool. ink/surface 10.8:1.

### 3. Dusk Ice — cooler, deeper, evening
Slightly darker cool surface and a periwinkle-blue chrome that separates cleanly from the bluer
elements. Reads calmer/moodier without going dark-mode.
```json
{ "surface":"#eef4f8", "ink":"#293c52", "slate":"#5a6672", "elements":"#4a7fc0",
  "path":"#22a8b0", "annotations":"#c85a55", "tint":"#8098c0", "chrome":"#4666a8" }
```
Character: quiet, twilight-cool, restful. ink/surface 10.2:1.

---

## ADVENTUROUS (genuinely different directions — still legible, still coherent)

### 4. Sencha — warm green tea
Warm off-white paper surface (like Ember) but the elements go **olive/matcha** instead of purple, and
chrome is a forest green. Warm and organic without being the purple Ember. Distinctly "not a tech app."
```json
{ "surface":"#f7f6f0", "ink":"#33402e", "slate":"#67685c", "elements":"#7a8a3a",
  "path":"#22a58a", "annotations":"#cf6a3c", "tint":"#a8b184", "chrome":"#5e7d3f" }
```
Character: earthy, calm, editorial. Warm counterpart to Glacier. ink/surface 10.1:1.

### 5. Wine — warm plum + teal
Warm near-white with **plum/mauve elements** and a wine chrome, kept legible; path stays teal for the
cool counterpoint that stops it going fully warm. Sophisticated, unexpected.
```json
{ "surface":"#f8f4f4", "ink":"#3d2c32", "slate":"#6e6066", "elements":"#9a5a7a",
  "path":"#3a9e8f", "annotations":"#c94a55", "tint":"#b892a4", "chrome":"#8a4f6e" }
```
Character: rich, boutique, distinctive. The boldest of the set. ink/surface 12.0:1.

### 6. Nocturne — indigo-violet on cool paper
Cool-neutral surface with **indigo/periwinkle elements** and a deep indigo chrome — a "blue hour"
feel that's more saturated and characterful than Ice without abandoning the cool family. A bridge
toward an eventual dark theme's accent language.
```json
{ "surface":"#f3f4f7", "ink":"#2b2f42", "slate":"#585c6a", "elements":"#5a5fb0",
  "path":"#2fa4a0", "annotations":"#cf5a6a", "tint":"#8f92c0", "chrome":"#4b4fa0" }
```
Character: moody indigo, contemporary, confident. ink/surface 12.0:1.

---

## How to use
1. **Appearance → preset chips** — Shipped (Ice, Frost, Ember, Slate) plus **Faithful to ice**
   (Glacier, Aurora, Dusk Ice) and **Adventurous** (Sencha, Wine, Nocturne). One click applies
   anchors + default glass/system.
2. To edit a template, change `paletteProposalTemplates.ts` and run `theme-derivation-test.ts`.
3. Promote a winner to shipped by moving its entry into `THEME_SHIPPED_PRESETS` in `themePresets.ts`
   (and optionally updating `anchors.default.json` if it becomes the new default).

## Design notes carried through all six
- **Chrome ≠ elements in hue** — the fix for the Ice "default" feeling. Every palette separates the
  interface accent from the content color.
- **A cool counterpoint in warm palettes** — Sencha/Wine keep `path` teal so warm themes don't go
  monochrome-warm and lose the ice DNA entirely.
- **annotations stays in the coral/red family** across all six — it's the "human moment / caution"
  signal and shouldn't drift far, for recognition consistency.
- **slate stays genuinely neutral** — it drives grids/rulers/muted text; a tinted slate muddies the
  chrome. Kept low-chroma everywhere.
