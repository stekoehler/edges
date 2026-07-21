/** Runtime theme prefs (localStorage) + live buildTheme apply. */

import { get, writable } from 'svelte/store'
import defaultInput from '../theme/anchors.default.json'
import { applyThemeCssVars, clearRuntimeThemeOverrides } from '../theme/applyTheme'
import { buildTheme } from '../theme/buildTheme'
import {
  matchThemePreset,
  themePresetById,
  THEME_PRESETS,
  THEME_SHIPPED_PRESETS,
} from '../theme/themePresets'
import { adjustOklch } from '../theme/oklch'
import type { ThemeAnchors, ThemeGlassConfig, ThemeInput, ThemeOutput, ThemeSystemColors } from '../theme/types'

export { THEME_PRESETS, THEME_SHIPPED_PRESETS }

const STORAGE_KEY = 'edges.studio.theme.v1'
const DEBOUNCE_MS = 150

export const DEFAULT_THEME_INPUT = defaultInput as ThemeInput

export interface StudioThemePrefs {
  anchors: ThemeAnchors
  glass: ThemeGlassConfig
  system: ThemeSystemColors
}

export interface StudioThemeState {
  prefs: StudioThemePrefs
  output: ThemeOutput
}

function defaultSystem(): ThemeSystemColors {
  const s = DEFAULT_THEME_INPUT.status
  return { warn: s.warn, success: s.successText }
}

function defaultPrefs(): StudioThemePrefs {
  return {
    anchors: { ...DEFAULT_THEME_INPUT.anchors },
    glass: { ...DEFAULT_THEME_INPUT.glass },
    system: defaultSystem(),
  }
}

function buildFromPrefs(prefs: StudioThemePrefs): ThemeOutput {
  const input: ThemeInput = {
    ...DEFAULT_THEME_INPUT,
    anchors: { ...prefs.anchors },
    glass: { ...prefs.glass },
    status: {
      ...DEFAULT_THEME_INPUT.status,
      info: prefs.anchors.chrome,
      warn: prefs.system.warn,
      successText: prefs.system.success,
      fail: prefs.system.warn,
    },
  }
  return buildTheme(input)
}

function legacyElementsFromAccent(accentHex: string): string {
  return adjustOklch(accentHex, { l: -0.05, c: 0.028, h: -14 })
}

/** v1 storage used `accent` for both chrome + elements lane derivation. */
function normalizeAnchors(raw: Partial<ThemeAnchors> & { accent?: string }): ThemeAnchors {
  const defaults = defaultPrefs().anchors
  const legacyAccent = raw.accent
  const anchors: ThemeAnchors = {
    surface: raw.surface ?? defaults.surface,
    ink: raw.ink ?? defaults.ink,
    slate: raw.slate ?? defaults.slate,
    path: raw.path ?? defaults.path,
    annotations: raw.annotations ?? defaults.annotations,
    elements: raw.elements ?? (legacyAccent ? legacyElementsFromAccent(legacyAccent) : defaults.elements),
    tint: raw.tint ?? legacyAccent ?? raw.chrome ?? defaults.tint,
    chrome: raw.chrome ?? legacyAccent ?? defaults.chrome,
  }
  return anchors
}

export function loadStudioThemePrefs(): StudioThemePrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultPrefs()
    const parsed = JSON.parse(raw) as Partial<StudioThemePrefs> & {
      anchors?: Partial<ThemeAnchors> & { accent?: string }
    }
    return {
      anchors: normalizeAnchors(parsed.anchors ?? {}),
      glass: { ...defaultPrefs().glass, ...parsed.glass },
      system: { ...defaultSystem(), ...parsed.system },
    }
  } catch {
    return defaultPrefs()
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | undefined
let pendingSavePrefs: StudioThemePrefs | null = null

function saveStudioThemePrefs(prefs: StudioThemePrefs) {
  pendingSavePrefs = null
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    /* ignore */
  }
}

function flushPendingThemeSave() {
  if (pendingSavePrefs) saveStudioThemePrefs(pendingSavePrefs)
}

export const studioTheme = writable<StudioThemeState>({
  prefs: defaultPrefs(),
  output: buildTheme(DEFAULT_THEME_INPUT),
})

function applyPrefs(prefs: StudioThemePrefs) {
  const output = buildFromPrefs(prefs)
  applyThemeCssVars(output.cssVars)
  studioTheme.set({ prefs, output })
}

export function initStudioTheme() {
  const prefs = loadStudioThemePrefs()
  applyPrefs(prefs)
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', flushPendingThemeSave)
  }
}

export function setStudioThemePrefs(patch: Partial<StudioThemePrefs>) {
  studioTheme.update((current) => {
    const prefs: StudioThemePrefs = {
      anchors: { ...current.prefs.anchors, ...patch.anchors },
      glass: { ...current.prefs.glass, ...patch.glass },
      system: { ...current.prefs.system, ...patch.system },
    }
    pendingSavePrefs = prefs
    if (debounceTimer) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => saveStudioThemePrefs(prefs), DEBOUNCE_MS)
    const output = buildFromPrefs(prefs)
    applyThemeCssVars(output.cssVars)
    return { prefs, output }
  })
}

export function resetStudioThemePrefs() {
  if (debounceTimer) clearTimeout(debounceTimer)
  pendingSavePrefs = null
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
  clearRuntimeThemeOverrides()
  const prefs = defaultPrefs()
  const output = buildFromPrefs(prefs)
  applyThemeCssVars(output.cssVars)
  studioTheme.set({ prefs, output })
}

export function applyThemePreset(presetId: string) {
  const preset = themePresetById(presetId)
  if (!preset) return
  setStudioThemePrefs({
    anchors: { ...preset.anchors },
    glass: { ...preset.glass },
    system: { ...preset.system },
  })
}

export function activeThemePresetId(): string | null {
  const prefs = get(studioTheme).prefs
  return matchThemePreset(prefs.anchors, prefs.glass, prefs.system)?.id ?? null
}

export function studioThemeIsCustom(): boolean {
  const prefs = get(studioTheme).prefs
  const defaults = defaultPrefs()
  return (
    JSON.stringify(prefs.anchors) !== JSON.stringify(defaults.anchors) ||
    JSON.stringify(prefs.glass) !== JSON.stringify(defaults.glass) ||
    JSON.stringify(prefs.system) !== JSON.stringify(defaults.system)
  )
}

const HEX_RE = /^#[0-9a-f]{6}$/i

export function normalizeHexInput(value: string): string | null {
  const trimmed = value.trim()
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`
  if (!HEX_RE.test(withHash)) return null
  return withHash.toLowerCase()
}
