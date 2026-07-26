/** User-saved appearance bundles (localStorage). */

import type { StudioThemePrefs } from './studioTheme'

export const USER_THEMES_STORAGE_KEY = 'edges.studio.userThemes.v1'
export const USER_THEMES_MAX = 12
export const THEME_BUNDLE_VERSION = 1

export interface ThemeBundle {
  bundleVersion: number
  id: string
  label: string
  createdAt: string
  prefs: StudioThemePrefs
}

function nowIso(): string {
  return new Date().toISOString()
}

function randomId(): string {
  return `ut_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function loadUserThemes(): ThemeBundle[] {
  try {
    const raw = localStorage.getItem(USER_THEMES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ThemeBundle[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((b) => b.bundleVersion === THEME_BUNDLE_VERSION && b.prefs)
  } catch {
    return []
  }
}

function saveUserThemes(bundles: ThemeBundle[]) {
  localStorage.setItem(USER_THEMES_STORAGE_KEY, JSON.stringify(bundles))
}

/** Replace saved appearances wholesale (coach-settings import). */
export function replaceUserThemes(bundles: ThemeBundle[]): void {
  const valid = bundles.filter((b) => b.bundleVersion === THEME_BUNDLE_VERSION && b.prefs)
  saveUserThemes(valid.slice(-USER_THEMES_MAX))
}

export function saveUserAppearance(label: string, prefs: StudioThemePrefs): ThemeBundle {
  const trimmed = label.trim()
  if (!trimmed) throw new Error('Appearance name required')
  const bundles = loadUserThemes()
  const existing = bundles.find((b) => b.label === trimmed)
  const bundle: ThemeBundle = existing
    ? { ...existing, prefs: structuredClone(prefs), createdAt: nowIso() }
    : {
        bundleVersion: THEME_BUNDLE_VERSION,
        id: randomId(),
        label: trimmed,
        createdAt: nowIso(),
        prefs: structuredClone(prefs),
      }
  let next = existing
    ? bundles.map((b) => (b.id === bundle.id ? bundle : b))
    : [...bundles, bundle]
  if (next.length > USER_THEMES_MAX) {
    next = next
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .slice(next.length - USER_THEMES_MAX)
  }
  saveUserThemes(next)
  return bundle
}

export function deleteUserTheme(id: string): void {
  const next = loadUserThemes().filter((b) => b.id !== id)
  saveUserThemes(next)
}

export function applyUserTheme(bundle: ThemeBundle): StudioThemePrefs {
  return structuredClone(bundle.prefs)
}

export function exportThemeBundle(prefs: StudioThemePrefs, label = 'Exported appearance'): string {
  const bundle: ThemeBundle = {
    bundleVersion: THEME_BUNDLE_VERSION,
    id: randomId(),
    label,
    createdAt: nowIso(),
    prefs: structuredClone(prefs),
  }
  return JSON.stringify(bundle, null, 2)
}

export function importThemeBundle(json: string): ThemeBundle {
  const parsed = JSON.parse(json) as Partial<ThemeBundle>
  if (parsed.bundleVersion !== THEME_BUNDLE_VERSION) {
    throw new Error(`Unsupported bundle version: ${parsed.bundleVersion}`)
  }
  if (!parsed.prefs?.anchors || !parsed.prefs.material || !parsed.prefs.chromaDerive) {
    throw new Error('Invalid theme bundle: missing prefs')
  }
  return {
    bundleVersion: THEME_BUNDLE_VERSION,
    id: parsed.id ?? randomId(),
    label: (parsed.label ?? 'Imported').trim(),
    createdAt: parsed.createdAt ?? nowIso(),
    prefs: structuredClone(parsed.prefs as StudioThemePrefs),
  }
}

export function prefsEqual(a: StudioThemePrefs, b: StudioThemePrefs): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function createThemeFromPreset(
  presetId: string,
  materialId: string | null,
  buildPrefs: (presetId: string) => StudioThemePrefs,
): StudioThemePrefs {
  const prefs = buildPrefs(presetId)
  return { ...prefs, materialId, presetId }
}

export function duplicateThemePrefs(prefs: StudioThemePrefs): StudioThemePrefs {
  return structuredClone(prefs)
}
