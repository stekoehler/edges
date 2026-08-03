/**
 * Forces handoff/print exports onto a specific theme snapshot instead of whatever's live in the
 * DOM. A printed sheet must never inherit an active dark theme (wastes ink, inverts on paper) —
 * the UI call site computes the coach's actual preset re-derived in light mode (see
 * `buildFromPrefs` in studioTheme.ts) and sets it here once before building a PDF.
 *
 * A module-level setter, not a build-option — mirrors `setRuntimeGlyphOverrides` in
 * glyphRegistry.ts, the existing pattern in this codebase for bridging a Svelte store into
 * otherwise-pure export code without importing the store directly.
 */
let cssVarOverride: Record<string, string> | null = null

export function setHandoffThemeCssVars(vars: Record<string, string> | null): void {
  cssVarOverride = vars
}

/** Resolve a CSS custom property for handoff export: forced override first, else the live DOM
 *  (headless/test contexts with neither fall through to the caller's own static fallback). */
export function resolveHandoffCssVar(name: string): string | null {
  if (cssVarOverride) return cssVarOverride[name] || null
  if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return null
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || null
}
