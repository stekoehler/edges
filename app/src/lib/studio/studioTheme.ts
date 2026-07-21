/** Runtime theme prefs (localStorage) + live buildTheme apply. */

import { get, writable } from 'svelte/store'
import defaultInput from '../theme/anchors.default.json'
import { applyThemeCssVars, clearRuntimeThemeOverrides } from '../theme/applyTheme'
import { buildTheme } from '../theme/buildTheme'
import {
  anchorsEqual,
  anchorsForPreset,
  ANCHOR_KEYS,
  findThemePresetForToggle,
  glassEqual,
  glassForPreset,
  LEGACY_PRESET_REDIRECT,
  matchThemePreset,
  systemEqual,
  themePresetById,
  THEME_PRESETS,
  THEME_SHIPPED_PRESETS,
  type ThemePreset,
} from '../theme/themePresets'
import { adjustOklch } from '../theme/oklch'
import {
  defaultDeriveForMode,
  defaultDeriveForPreset,
  glassForMode,
  type ThemeAnchors,
  type ThemeDeriveConfig,
  type ThemeGlassConfig,
  type ThemeInput,
  type ThemeMode,
  type ThemeOutput,
  type ThemeSystemColors,
} from '../theme/types'

export { THEME_PRESETS, THEME_SHIPPED_PRESETS }
export { defaultDeriveForMode, DEFAULT_DERIVE_LIGHT, DEFAULT_DERIVE_DARK, DEFAULT_DERIVE_ICE_LIGHT, defaultDeriveForPreset, glassForMode } from '../theme/types'
export { anchorsForPreset, glassForPreset, matchThemePreset } from '../theme/themePresets'

const STORAGE_KEY = 'edges.studio.theme.v2'
const LEGACY_STORAGE_KEY = 'edges.studio.theme.v1'
const DEBOUNCE_MS = 150

export const DEFAULT_THEME_INPUT = defaultInput as ThemeInput

export interface StudioThemePrefs {
  anchors: ThemeAnchors
  glass: ThemeGlassConfig
  system: ThemeSystemColors
  mode: ThemeMode
  derive: ThemeDeriveConfig
  /** Active preset chip — drives mode toggle anchor swap. */
  presetId: string | null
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
    mode: 'light',
    derive: defaultDeriveForPreset('ice', 'light'),
    presetId: 'ice',
  }
}

const GLASS_KEYS: (keyof ThemeGlassConfig)[] = [
  'paneBg',
  'paneHeader',
  'border',
  'edge',
  'highlight',
  'blur',
  'saturation',
]

function isFullAnchors(patch: Partial<ThemeAnchors>): patch is ThemeAnchors {
  return ANCHOR_KEYS.every((k) => patch[k] !== undefined)
}

function isFullGlass(patch: Partial<ThemeGlassConfig>): patch is ThemeGlassConfig {
  return GLASS_KEYS.every((k) => patch[k] !== undefined)
}

function isFullDerive(patch: Partial<ThemeDeriveConfig>): patch is ThemeDeriveConfig {
  return patch.veilStrength !== undefined && patch.iceDepth !== undefined &&
    patch.elevationStyle !== undefined && patch.glowStrength !== undefined
}

function buildFromPrefs(prefs: StudioThemePrefs): ThemeOutput {
  const input: ThemeInput = {
    ...DEFAULT_THEME_INPUT,
    anchors: { ...prefs.anchors },
    glass: { ...prefs.glass },
    mode: prefs.mode,
    derive: { ...prefs.derive },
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

function presetMatchesPrefs(preset: ThemePreset, prefs: StudioThemePrefs): boolean {
  const bundleAnchors = anchorsForPreset(preset, prefs.mode)
  const bundleGlass = glassForPreset(preset, prefs.mode)
  return (
    anchorsEqual(bundleAnchors, prefs.anchors) &&
    glassEqual(bundleGlass, prefs.glass) &&
    systemEqual(preset.system, prefs.system)
  )
}

/** Drop stale presetId; infer chip when anchors still match a preset bundle. */
function reconcilePresetId(prefs: StudioThemePrefs): StudioThemePrefs {
  const matched = matchThemePreset(prefs.anchors, prefs.glass, prefs.system, prefs.mode)
  if (prefs.presetId) {
    const preset = themePresetById(prefs.presetId)
    if (preset && presetMatchesPrefs(preset, prefs)) {
      return { ...prefs, presetId: preset.id }
    }
  }
  return { ...prefs, presetId: matched?.id ?? null }
}

function parseStoredPrefs(raw: string): StudioThemePrefs {
  const parsed = JSON.parse(raw) as Partial<StudioThemePrefs> & {
    anchors?: Partial<ThemeAnchors> & { accent?: string }
    mode?: ThemeMode
    derive?: Partial<ThemeDeriveConfig>
    presetId?: string | null
  }
  const mode: ThemeMode = parsed.mode === 'dark' ? 'dark' : 'light'
  const anchors = normalizeAnchors(parsed.anchors ?? {})
  const glass = { ...defaultPrefs().glass, ...parsed.glass }
  const system = { ...defaultSystem(), ...parsed.system }
  let prefs: StudioThemePrefs = {
    anchors,
    glass,
    system,
    mode,
    derive: { ...defaultDeriveForMode(mode), ...parsed.derive },
    presetId: parsed.presetId ?? null,
  }
  prefs = reconcilePresetId(prefs)
  prefs.derive = { ...defaultDeriveForPreset(prefs.presetId, mode), ...parsed.derive }
  return prefs
}

export function loadStudioThemePrefs(): StudioThemePrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return defaultPrefs()
    return parseStoredPrefs(raw)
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
    localStorage.removeItem(LEGACY_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

function flushPendingThemeSave() {
  if (pendingSavePrefs) saveStudioThemePrefs(pendingSavePrefs)
}

export const studioTheme = writable<StudioThemeState>({
  prefs: defaultPrefs(),
  output: buildTheme({
    ...DEFAULT_THEME_INPUT,
    mode: 'light',
    derive: defaultDeriveForPreset('ice', 'light'),
  }),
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
    const mode = patch.mode ?? current.prefs.mode
    const nextAnchors = patch.anchors
      ? isFullAnchors(patch.anchors)
        ? { ...patch.anchors }
        : { ...current.prefs.anchors, ...(patch.anchors as Partial<ThemeAnchors>) }
      : { ...current.prefs.anchors }
    const nextGlass = patch.glass
      ? isFullGlass(patch.glass)
        ? { ...patch.glass }
        : { ...current.prefs.glass, ...(patch.glass as Partial<ThemeGlassConfig>) }
      : { ...current.prefs.glass }
    const nextDerive = patch.derive
      ? isFullDerive(patch.derive)
        ? { ...patch.derive }
        : { ...current.prefs.derive, ...(patch.derive as Partial<ThemeDeriveConfig>) }
      : { ...current.prefs.derive }
    const prefs: StudioThemePrefs = reconcilePresetId({
      anchors: nextAnchors,
      glass: nextGlass,
      system: patch.system ? { ...current.prefs.system, ...patch.system } : { ...current.prefs.system },
      mode,
      derive: nextDerive,
      presetId: patch.presetId !== undefined ? patch.presetId : current.prefs.presetId,
    })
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
    localStorage.removeItem(LEGACY_STORAGE_KEY)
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
  const legacy = LEGACY_PRESET_REDIRECT[presetId]
  const preset = themePresetById(presetId)
  if (!preset) return
  const mode = legacy?.mode ?? get(studioTheme).prefs.mode
  setStudioThemePrefs({
    anchors: anchorsForPreset(preset, mode),
    glass: glassForPreset(preset, mode),
    system: { ...preset.system },
    mode,
    derive: defaultDeriveForPreset(preset.id, mode),
    presetId: preset.id,
  })
}

function resolveActivePreset(prefs: StudioThemePrefs) {
  if (prefs.presetId) {
    const byId = themePresetById(prefs.presetId)
    if (byId) return byId
  }
  return findThemePresetForToggle(prefs.anchors, prefs.system)
}

/** Light/Dark toggle — swap paired anchors when prefs still match the active preset bundle. */
export function setStudioThemeMode(mode: ThemeMode) {
  const current = get(studioTheme).prefs
  const preset = resolveActivePreset(current)
  const linkedPreset = preset && presetMatchesPrefs(preset, current) ? preset : null
  const anchors = linkedPreset ? anchorsForPreset(linkedPreset, mode) : current.anchors
  const glass = linkedPreset ? glassForPreset(linkedPreset, mode) : glassForMode(current.glass, mode)
  setStudioThemePrefs({
    mode,
    anchors,
    glass,
    derive: { ...current.derive },
    presetId: linkedPreset?.id ?? null,
  })
}

export function activeThemePresetId(): string | null {
  const prefs = get(studioTheme).prefs
  return matchThemePreset(prefs.anchors, prefs.glass, prefs.system, prefs.mode)?.id ?? null
}

export function studioThemeIsCustom(): boolean {
  const prefs = get(studioTheme).prefs
  const defaults = defaultPrefs()
  return (
    JSON.stringify(prefs.anchors) !== JSON.stringify(defaults.anchors) ||
    JSON.stringify(prefs.glass) !== JSON.stringify(defaults.glass) ||
    JSON.stringify(prefs.system) !== JSON.stringify(defaults.system) ||
    prefs.mode !== defaults.mode ||
    JSON.stringify(prefs.derive) !== JSON.stringify(defaults.derive)
  )
}

const HEX_RE = /^#[0-9a-f]{6}$/i

export function normalizeHexInput(value: string): string | null {
  const trimmed = value.trim()
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`
  if (!HEX_RE.test(withHash)) return null
  return withHash.toLowerCase()
}
