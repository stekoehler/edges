/** Runtime theme prefs (localStorage) + live buildTheme apply. */

import { get, writable } from 'svelte/store'
import defaultInput from '../theme/anchors.default.json'
import { applyThemeCssVars, clearRuntimeThemeOverrides } from '../theme/applyTheme'
import { buildTheme } from '../theme/buildTheme'
import { syncMaterialRuntime } from './materialRuntime'
import {
  chromaDeriveFromLegacy,
  defaultMaterial,
  deriveConfigFromMaterial,
  glassConfigFromMaterial,
  materialEqual,
  materialForMode,
  materialFromLegacy,
  type Material,
} from '../theme/material'
import {
  anchorsEqual,
  anchorsForPreset,
  ANCHOR_KEYS,
  chromaDeriveForPreset,
  findThemePresetForToggle,
  glassEqual,
  glassForPreset,
  LEGACY_PRESET_REDIRECT,
  matchThemePreset,
  materialForPreset,
  systemForPreset,
  systemEqual,
  themePresetById,
  THEME_PRESETS,
  THEME_SHIPPED_PRESETS,
  type ThemePreset,
} from '../theme/themePresets'
import { presetSupportsMode, shouldClearPresetIdOnLoad } from '../theme/themeCatalog'
import { materialPresetById } from '../theme/materialPresets'
import { adjustOklch } from '../theme/oklch'
import {
  defaultChromaDeriveForPreset,
  defaultDeriveForMode,
  defaultDeriveForPreset,
  type ChromaDerive,
  type ThemeAnchors,
  type ThemeDeriveConfig,
  type ThemeGlassConfig,
  type ThemeInput,
  type ThemeMode,
  type ThemeOutput,
  type ThemeSystemColors,
} from '../theme/types'

export { THEME_PRESETS, THEME_SHIPPED_PRESETS }
export {
  coachThemePresets,
  devArchivedPresets,
  devWipPresets,
  isCoachApplicable,
  presetSupportsMode,
} from '../theme/themeCatalog'
export {
  defaultDeriveForMode,
  DEFAULT_DERIVE_LIGHT,
  DEFAULT_DERIVE_DARK,
  DEFAULT_DERIVE_ICE_LIGHT,
  defaultDeriveForPreset,
  defaultChromaDeriveForPreset,
  glassForMode,
} from '../theme/types'
export { materialForMode, materialEqual, glassEqual, defaultMaterial } from '../theme/material'
export {
  anchorsForPreset,
  chromaDeriveForPreset,
  glassForPreset,
  materialForPreset,
  matchThemePreset,
} from '../theme/themePresets'
export {
  saveUserAppearance,
  deleteUserTheme,
  loadUserThemes,
  applyUserTheme,
  exportThemeBundle,
  importThemeBundle,
  prefsEqual,
  createThemeFromPreset,
  duplicateThemePrefs,
  type ThemeBundle,
} from './userThemes'

const STORAGE_KEY = 'edges.studio.theme.v3'
const LEGACY_STORAGE_KEY_V2 = 'edges.studio.theme.v2'

/** Light/dark cousins — mode toggle swaps chip instead of Ice fallback. */
const THEME_MODE_PAIRS: Partial<Record<string, { light: string; dark: string }>> = {
  glass: { light: 'glass', dark: 'smoked-glass' },
  'smoked-glass': { light: 'glass', dark: 'smoked-glass' },
}
const LEGACY_STORAGE_KEY_V1 = 'edges.studio.theme.v1'
const DEBOUNCE_MS = 150

export const DEFAULT_THEME_INPUT = defaultInput as ThemeInput

export interface StudioThemePrefs {
  anchors: ThemeAnchors
  material: Material
  chromaDerive: ChromaDerive
  system: ThemeSystemColors
  mode: ThemeMode
  /** Active chroma preset chip. */
  presetId: string | null
  /** Active material preset chip (dev). */
  materialId: string | null
}

export interface StudioThemeState {
  prefs: StudioThemePrefs
  output: ThemeOutput
}

function defaultSystem(): ThemeSystemColors {
  const s = DEFAULT_THEME_INPUT.status
  return { warn: s.warn, success: s.successText, error: s.error, info: s.info }
}

function defaultPrefs(): StudioThemePrefs {
  const mode: ThemeMode = 'light'
  const presetId = 'ice'
  return {
    anchors: { ...DEFAULT_THEME_INPUT.anchors },
    material: defaultMaterial(),
    chromaDerive: defaultChromaDeriveForPreset(presetId, mode),
    system: defaultSystem(),
    mode,
    presetId,
    materialId: 'default',
  }
}

export { defaultPrefs as defaultStudioThemePrefs }

const MATERIAL_GLASS_KEYS: (keyof ThemeGlassConfig)[] = [
  'paneBg',
  'paneHeader',
  'border',
  'edge',
  'highlight',
  'blur',
  'saturation',
  'veil',
  'faint',
  'insetHighlight',
]

function isFullAnchors(patch: Partial<ThemeAnchors>): patch is ThemeAnchors {
  return ANCHOR_KEYS.every((k) => patch[k] !== undefined)
}

function isFullMaterial(patch: Partial<Material>): patch is Material {
  return (
    MATERIAL_GLASS_KEYS.every((k) => patch[k] !== undefined) &&
    patch.veilStrength !== undefined &&
    patch.elevationStyle !== undefined &&
    patch.glowStrength !== undefined &&
    patch.radius !== undefined &&
    patch.gradient !== undefined &&
    patch.pane !== undefined &&
    patch.enabledOn !== undefined
  )
}

function isFullChromaDerive(patch: Partial<ChromaDerive>): patch is ChromaDerive {
  return patch.iceDepth !== undefined && patch.rinkGlowStrength !== undefined
}

/** Exported for the handoff export call site — needs the coach's preset re-derived in light
 *  mode specifically, not the live (possibly dark) theme. Pure; no DOM access. */
export function buildFromPrefs(prefs: StudioThemePrefs): ThemeOutput {
  const input: ThemeInput = {
    ...DEFAULT_THEME_INPUT,
    anchors: { ...prefs.anchors },
    material: { ...prefs.material },
    chromaDerive: { ...prefs.chromaDerive },
    mode: prefs.mode,
    status: {
      ...DEFAULT_THEME_INPUT.status,
      info: prefs.system.info,
      warn: prefs.system.warn,
      successText: prefs.system.success,
      error: prefs.system.error,
      fail: prefs.system.error,
      block: prefs.system.error,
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

function normalizeMaterial(raw: Partial<Material>): Material {
  const base = defaultMaterial()
  return {
    ...base,
    ...raw,
    radius: { ...base.radius, ...(raw.radius ?? {}) },
    specular: { ...base.specular, ...(raw.specular ?? {}) },
    gradient: { ...base.gradient, ...(raw.gradient ?? {}) },
    pane: { ...base.pane, ...(raw.pane ?? {}) },
    edgeRim: { ...base.edgeRim, ...(raw.edgeRim ?? {}) },
    grain: { ...base.grain, ...(raw.grain ?? {}) },
    pointer: { ...base.pointer, ...(raw.pointer ?? {}) },
    ambient: { ...base.ambient, ...(raw.ambient ?? {}) },
    enabledOn: raw.enabledOn ? [...raw.enabledOn] : base.enabledOn,
  }
}

function clearNonCoachPresetId(prefs: StudioThemePrefs): StudioThemePrefs {
  if (prefs.presetId && shouldClearPresetIdOnLoad(prefs.presetId)) {
    return { ...prefs, presetId: null }
  }
  return prefs
}

function effectiveModeForPreset(preset: ThemePreset, currentMode: ThemeMode): ThemeMode {
  if (preset.modes.length === 1) return preset.modes[0]
  if (presetSupportsMode(preset, currentMode)) return currentMode
  return preset.modes[0]
}

function presetMatchesPrefs(preset: ThemePreset, prefs: StudioThemePrefs): boolean {
  const bundleAnchors = anchorsForPreset(preset, prefs.mode)
  const bundleSystem = systemForPreset(preset, prefs.mode)
  if (!anchorsEqual(bundleAnchors, prefs.anchors)) return false
  if (!systemEqual(bundleSystem, prefs.system)) return false
  if (preset.materialBundle || preset.darkMaterialBundle) {
    return materialEqual(materialForPreset(preset, prefs.mode), prefs.material)
  }
  const bundleGlass = glassForPreset(preset, prefs.mode)
  const prefsGlass = glassConfigFromMaterial(prefs.material)
  return glassEqual(bundleGlass, prefsGlass)
}

function reconcilePresetId(prefs: StudioThemePrefs): StudioThemePrefs {
  let presetId = prefs.presetId
  if (presetId === 'glass' && prefs.mode === 'dark') presetId = 'smoked-glass'
  if (presetId === 'smoked-glass' && prefs.mode === 'light') presetId = 'glass'
  const base = presetId === prefs.presetId ? prefs : { ...prefs, presetId }
  const matched = matchThemePreset(base.anchors, base.material, base.system, base.mode)
  if (base.presetId) {
    const preset = themePresetById(base.presetId)
    if (preset && presetMatchesPrefs(preset, base)) {
      return { ...base, presetId: preset.id }
    }
  }
  if (matched?.tier === 'shipping') {
    return { ...base, presetId: matched.id }
  }
  return { ...base, presetId: null }
}

function migrateV2Prefs(parsed: Record<string, unknown>): StudioThemePrefs {
  const mode: ThemeMode = parsed.mode === 'dark' ? 'dark' : 'light'
  const anchors = normalizeAnchors((parsed.anchors as Partial<ThemeAnchors>) ?? {})
  const v2Glass = { ...DEFAULT_THEME_INPUT.glass, ...(parsed.glass as Partial<ThemeGlassConfig>) }
  const derive = { ...defaultDeriveForMode(mode), ...(parsed.derive as Partial<ThemeDeriveConfig>) }
  let prefs: StudioThemePrefs = {
    anchors,
    material: materialFromLegacy(v2Glass, derive),
    chromaDerive: chromaDeriveFromLegacy(derive as ThemeDeriveConfig),
    system: { ...defaultSystem(), ...(parsed.system as Partial<ThemeSystemColors>) },
    mode,
    presetId: (parsed.presetId as string | null) ?? null,
    materialId: 'default',
  }
  prefs = reconcilePresetId(prefs)
  prefs.chromaDerive = {
    ...defaultChromaDeriveForPreset(prefs.presetId, mode),
    iceDepth: (parsed.derive as Partial<ThemeDeriveConfig>)?.iceDepth ?? prefs.chromaDerive.iceDepth,
    rinkGlowStrength:
      (parsed.derive as Partial<ThemeDeriveConfig>)?.rinkGlowStrength ?? prefs.chromaDerive.rinkGlowStrength,
  }
  return prefs
}

function parseStoredPrefs(raw: string): StudioThemePrefs {
  const parsed = JSON.parse(raw) as Partial<StudioThemePrefs> & {
    anchors?: Partial<ThemeAnchors> & { accent?: string }
    glass?: Partial<ThemeGlassConfig>
    derive?: Partial<ThemeDeriveConfig>
    mode?: ThemeMode
    presetId?: string | null
    materialId?: string | null
  }

  if (parsed.material && parsed.chromaDerive) {
    const mode: ThemeMode = parsed.mode === 'dark' ? 'dark' : 'light'
    let prefs: StudioThemePrefs = {
      anchors: normalizeAnchors(parsed.anchors ?? {}),
      material: normalizeMaterial(parsed.material),
      chromaDerive: { ...defaultChromaDeriveForPreset(parsed.presetId ?? null, mode), ...parsed.chromaDerive },
      system: { ...defaultSystem(), ...parsed.system },
      mode,
      presetId: parsed.presetId ?? null,
      materialId: parsed.materialId ?? 'default',
    }
    prefs = reconcilePresetId(prefs)
    prefs = clearNonCoachPresetId(prefs)
    return prefs
  }

  return clearNonCoachPresetId(migrateV2Prefs(parsed as Record<string, unknown>))
}

function hydrateMaterialFromPreset(prefs: StudioThemePrefs): StudioThemePrefs {
  if (!prefs.presetId) return prefs
  const preset = themePresetById(prefs.presetId)
  if (!preset?.materialBundle) return prefs
  return {
    ...prefs,
    material: materialForPreset(preset, prefs.mode),
    chromaDerive: chromaDeriveForPreset(preset, prefs.mode),
    materialId: preset.materialId ?? prefs.materialId,
  }
}

export function loadStudioThemePrefs(): StudioThemePrefs {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY_V2) ??
      localStorage.getItem(LEGACY_STORAGE_KEY_V1)
    if (!raw) return defaultPrefs()
    return hydrateMaterialFromPreset(parseStoredPrefs(raw))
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
    localStorage.removeItem(LEGACY_STORAGE_KEY_V2)
    localStorage.removeItem(LEGACY_STORAGE_KEY_V1)
  } catch {
    /* ignore */
  }
}

function flushPendingThemeSave() {
  if (pendingSavePrefs) saveStudioThemePrefs(pendingSavePrefs)
}

function studioShellEl(): HTMLElement | null {
  if (typeof document === 'undefined') return null
  const root = document.querySelector('.studio-root')
  if (root instanceof HTMLElement) return root
  const launch = document.querySelector('.launch-shell')
  if (launch instanceof HTMLElement) return launch
  const studio = document.querySelector('.studio')
  return studio instanceof HTMLElement ? studio : null
}

/** Gate for materialShell.css — studio, library launch, and recovery surfaces. */
export function syncStudioMaterialShell(prefs: StudioThemePrefs): void {
  if (typeof document === 'undefined') return
  const kind = prefs.material.gradient.kind
  const paneStrategy = prefs.material.pane.kind
  for (const el of document.querySelectorAll('.studio-root, .studio, .launch-shell')) {
    if (el instanceof HTMLElement) {
      el.dataset.materialGradient = kind
      el.dataset.paneStrategy = paneStrategy
    }
  }
}

export const studioTheme = writable<StudioThemeState>({
  prefs: defaultPrefs(),
  output: buildTheme({
    ...DEFAULT_THEME_INPUT,
    material: defaultMaterial(),
    chromaDerive: defaultChromaDeriveForPreset('ice', 'light'),
    mode: 'light',
  }),
})

function applyPrefs(prefs: StudioThemePrefs) {
  const output = buildFromPrefs(prefs)
  applyThemeCssVars(output.cssVars)
  syncStudioMaterialShell(prefs)
  if (typeof document !== 'undefined') {
    syncMaterialRuntime(studioShellEl(), prefs.material)
  }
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
    const nextMaterial = patch.material
      ? isFullMaterial(patch.material)
        ? { ...patch.material }
        : { ...current.prefs.material, ...(patch.material as Partial<Material>) }
      : { ...current.prefs.material }
    const nextChroma = patch.chromaDerive
      ? isFullChromaDerive(patch.chromaDerive)
        ? { ...patch.chromaDerive }
        : { ...current.prefs.chromaDerive, ...(patch.chromaDerive as Partial<ChromaDerive>) }
      : { ...current.prefs.chromaDerive }
    const prefs: StudioThemePrefs = reconcilePresetId({
      anchors: nextAnchors,
      material: nextMaterial,
      chromaDerive: nextChroma,
      system: patch.system ? { ...current.prefs.system, ...patch.system } : { ...current.prefs.system },
      mode,
      presetId: patch.presetId !== undefined ? patch.presetId : current.prefs.presetId,
      materialId: patch.materialId !== undefined ? patch.materialId : current.prefs.materialId,
    })
    pendingSavePrefs = prefs
    if (debounceTimer) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => saveStudioThemePrefs(prefs), DEBOUNCE_MS)
    const output = buildFromPrefs(prefs)
    applyThemeCssVars(output.cssVars)
    syncStudioMaterialShell(prefs)
    if (typeof document !== 'undefined') {
      syncMaterialRuntime(studioShellEl(), prefs.material)
    }
    return { prefs, output }
  })
}

export function resetStudioThemePrefs() {
  if (debounceTimer) clearTimeout(debounceTimer)
  pendingSavePrefs = null
  try {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(LEGACY_STORAGE_KEY_V2)
    localStorage.removeItem(LEGACY_STORAGE_KEY_V1)
  } catch {
    /* ignore */
  }
  clearRuntimeThemeOverrides()
  const prefs = defaultPrefs()
  const output = buildFromPrefs(prefs)
  applyThemeCssVars(output.cssVars)
  studioTheme.set({ prefs, output })
}

export interface ApplyThemePresetOptions {
  allowWip?: boolean
  allowArchived?: boolean
  /** Override current mode when applying (e.g. Ice fallback after mode toggle). */
  mode?: ThemeMode
}

export function applyThemePreset(presetId: string, options?: ApplyThemePresetOptions) {
  const legacy = LEGACY_PRESET_REDIRECT[presetId]
  const preset = themePresetById(presetId)
  if (!preset) return
  if (preset.tier === 'archived' && !options?.allowArchived) return
  if (preset.tier === 'wip' && !options?.allowWip) return

  const currentMode = options?.mode ?? get(studioTheme).prefs.mode
  const mode =
    options?.mode ??
    (presetSupportsMode(preset, currentMode)
      ? currentMode
      : (legacy?.mode ?? effectiveModeForPreset(preset, currentMode)))
  const material = materialForPreset(preset, mode)
  setStudioThemePrefs({
    anchors: anchorsForPreset(preset, mode),
    material,
    chromaDerive: chromaDeriveForPreset(preset, mode),
    system: { ...systemForPreset(preset, mode) },
    mode,
    presetId: preset.id,
    materialId:
      preset.materialId ??
      (preset.materialBundle || preset.darkMaterialBundle ? null : 'default'),
  })
}

export function applyMaterialPreset(materialId: string) {
  const preset = materialPresetById(materialId)
  if (!preset) return
  setStudioThemePrefs({
    material: structuredClone(preset.material),
    materialId: preset.id,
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

  if (linkedPreset && !presetSupportsMode(linkedPreset, mode)) {
    const pair = THEME_MODE_PAIRS[linkedPreset.id]
    if (pair?.[mode]) {
      applyThemePreset(pair[mode], { mode })
      return
    }
    applyThemePreset('ice', { mode })
    return
  }

  const anchors = linkedPreset ? anchorsForPreset(linkedPreset, mode) : current.anchors
  const material = linkedPreset?.materialBundle
    ? materialForPreset(linkedPreset, mode)
    : linkedPreset
      ? {
          ...materialForPreset(linkedPreset, mode),
          veilStrength: current.material.veilStrength,
          glowStrength: current.material.glowStrength,
          elevationStyle: current.material.elevationStyle,
          radius: current.material.radius,
          specular: current.material.specular,
          gradient: current.material.gradient,
          edgeRim: current.material.edgeRim,
          grain: current.material.grain,
          pointer: current.material.pointer,
          ambient: current.material.ambient,
          enabledOn: current.material.enabledOn,
        }
      : materialForMode(current.material, mode)
  const system = linkedPreset ? systemForPreset(linkedPreset, mode) : current.system
  const presetDefinesChroma =
    linkedPreset != null &&
    (linkedPreset.chromaDerive != null ||
      (mode === 'dark' && linkedPreset.darkChromaDerive != null))
  setStudioThemePrefs({
    mode,
    anchors,
    material,
    system: { ...system },
    chromaDerive: linkedPreset
      ? presetDefinesChroma
        ? chromaDeriveForPreset(linkedPreset, mode)
        : current.chromaDerive
      : current.chromaDerive,
    presetId: linkedPreset?.id ?? null,
    materialId: linkedPreset?.materialId ?? current.materialId,
  })
}

export function activeThemePresetId(): string | null {
  const prefs = get(studioTheme).prefs
  return matchThemePreset(prefs.anchors, prefs.material, prefs.system, prefs.mode)?.id ?? null
}

export function studioThemeIsCustom(): boolean {
  const prefs = get(studioTheme).prefs
  const defaults = defaultPrefs()
  return (
    JSON.stringify(prefs.anchors) !== JSON.stringify(defaults.anchors) ||
    JSON.stringify(prefs.material) !== JSON.stringify(defaults.material) ||
    JSON.stringify(prefs.system) !== JSON.stringify(defaults.system) ||
    prefs.mode !== defaults.mode ||
    JSON.stringify(prefs.chromaDerive) !== JSON.stringify(defaults.chromaDerive)
  )
}

const HEX_RE = /^#[0-9a-f]{6}$/i

export function normalizeHexInput(value: string): string | null {
  const trimmed = value.trim()
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`
  if (!HEX_RE.test(withHash)) return null
  return withHash.toLowerCase()
}

/** @deprecated — use prefs.material glass slice */
export function prefsGlass(prefs: StudioThemePrefs): ThemeGlassConfig {
  return glassConfigFromMaterial(prefs.material)
}

/** @deprecated — use prefs.chromaDerive + material tuning fields */
export function prefsDerive(prefs: StudioThemePrefs): ThemeDeriveConfig {
  return deriveConfigFromMaterial(prefs.material, prefs.chromaDerive)
}
