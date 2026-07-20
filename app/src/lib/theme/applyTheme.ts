/** Inject generated theme CSS vars on :root (runtime overrides above theme.css). */

let appliedKeys: string[] = []

export function applyThemeCssVars(cssVars: Record<string, string>): void {
  if (typeof document === 'undefined') return
  clearRuntimeThemeOverrides()
  const root = document.documentElement
  for (const [key, value] of Object.entries(cssVars)) {
    root.style.setProperty(key, value)
    appliedKeys.push(key)
  }
}

export function clearRuntimeThemeOverrides(): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  for (const key of appliedKeys) {
    root.style.removeProperty(key)
  }
  appliedKeys = []
}
