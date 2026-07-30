# App icon renderer handoff — glass **e**

**From:** EDGES Studio (Stefan + implementation agent)  
**To:** Glass/ice path renderer agent  
**Status:** Ready for render — favicon (flat ink) already shipped; this handoff is for **3D glass app icons**.

---

## Goal

Produce **two square app-icon masters** (1024×1024 PNG minimum) of the EDGES opening **e** as a **refractive glass/ice** stroke on:

1. **Prism iridescent** background (EDGES Prism theme — spectral frost + violet chrome family)
2. **Pure black** background (`#000000`)

Downstream sizes (crop/scale from master): **180×180** (`apple-touch-icon`), **512×512** (PWA), **32×32** (favicon reference only — flat version already exists).

---

## Assets (this folder)

| File | Purpose |
|------|---------|
| `edges-e-path.svg` | **Centerline path** — single cubic stroke, opening **e**. Extrude/tube/revolve for glass body. `viewBox="-3.3672 -1.8693 6.7238 3.8324"`. |
| `background-prism-iridescent.svg` | 1024×1024 **Prism pane-header** iridescent field (spectral sweep at 128°, boosted for icon pop). Regenerate: `uv run python scripts/export_prism_icon_background.py`. |
| `background-black.svg` | 1024×1024 solid black reference. |
| `prism-theme-reference.json` | Material anchors + iridescent params from `showcasePresets.ts` (Prism preset). |
| `../favicon-reference.svg` | Copy of shipped flat favicon (black ink on white) — **composition/framing reference only**, not the glass target. |

**Canonical source path (repo):** `samples/favicon-e.svg` — re-import does not affect this handoff; edit path there if the glyph changes.

---

## Framing (match shipped favicon)

- **Width-fill, no horizontal padding** — the **e** should span edge-to-edge horizontally in the square.
- **Vertical center** — the glyph is ~2:1 wide; expect letterboxing top/bottom in the square (correct).
- **Do not** include the left flourish from the full wordmark — this path is already the isolated **e**.

---

## Glass / ice material brief

- **Readable at 64px** — simplify internal caustics; prioritize rim highlight and one clear specular.
- **Blade-trace identity** — thin calligraphic tube, not a chunky letterform. Round caps at path ends (tips soften naturally).
- **Refraction** — background should bend through the glass (especially on the iridescent variant); subtle dispersion at edges is on-brand for Prism.
- **Ice variant** (optional if your renderer distinguishes): slightly cooler IOR, less rainbow than iridescent glass; fine for black-bg icon.
- **Not** metallic — no Quicksilver steel. Glass / ice / prism spectrum only.

---

## Prompt for renderer agent

Copy everything below the line into your renderer session:

---

**Task:** Render EDGES app icon masters from the supplied centerline SVG.

**Inputs:**
- Path: `edges-e-path.svg` (centerline stroke — convert to glass volume via your pipeline)
- Background A: `background-prism-iridescent.svg` (use as HDRI / backdrop / plate — match spectral character)
- Background B: `background-black.svg` (`#000000`)
- Theme params: `prism-theme-reference.json` (chrome accent `#6e5ce6`, iridescent material)

**Outputs (PNG, sRGB):**
1. `edges-app-icon-prism-1024.png` — glass **e** on Prism iridescent background
2. `edges-app-icon-black-1024.png` — glass **e** on black background
3. Optional: `edges-app-icon-prism-512.png`, `edges-app-icon-black-512.png`, `edges-app-icon-prism-180.png`, `edges-app-icon-black-180.png`

**Composition:**
- Square 1:1, 1024×1024
- Glyph width fills the frame (no side padding); vertically centered
- Camera: orthographic or mild telephoto — no dramatic perspective
- Lighting: soft key from upper-left (~10 o'clock), faint fill; iridescent variant should pick up spectral edge color from the backdrop

**Glass look:**
- Clear/translucent ice-glass, refractive, thin ribbon stroke
- Round path caps; slight meniscus at tips
- Specular highlight along upper-left edge of the stroke
- Prism variant: subtle chromatic aberration / dispersion at glancing angles (violet–rose–mint family, not rainbow circus)
- Black variant: glass reads via rim light + refraction against black; avoid gray fog

**Do not:**
- Add text, wordmark flourishes, or the full "edges" word
- Use flat black ink (that's the favicon, not this job)
- Crop with padding on the sides

**Reference check:** Compare silhouette scale to `favicon-reference.svg` (flat) — glass icon should occupy the same horizontal extent.

**Return:** PNG masters + short note on glass settings used (IOR, roughness, dispersion) so we can re-render if the path updates.

---

## After delivery (EDGES repo)

1. Place masters in `app/public/brand/` (e.g. `app-icon-prism-1024.png`, `app-icon-black-1024.png`).
2. Wire `apple-touch-icon` in `app/index.html` + `app/rinkside/index.html`.
3. Keep `favicon.svg` as the flat tab icon (already shipped) unless product wants glass at 32px (usually too busy).

---

## EDGES context

- **Product:** figure skating choreography planner (Studio + Library)
- **Mark:** handwritten blade-trace wordmark; opening **e** is the icon glyph
- **Design system:** `docs/MATERIAL_LAYER.md`, `docs/APPEARANCE_PANEL.md` (Prism preset)
