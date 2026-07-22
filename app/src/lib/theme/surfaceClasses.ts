/** Surface class taxonomy — material rendering tiers. */

import type { Material, MaterialClass } from './material'

export type { MaterialClass } from './material'

/** Component / shell bindings for data-surface attributes. */
export const SURFACE_CLASS_BINDINGS: Record<string, MaterialClass> = {
  'studio-top-bar': 'chrome',
  'floating-pane': 'pane',
  'floating-pane-header': 'paneHeader',
  'path-draw-hud': 'overlay',
  'chapter-create-dialog': 'overlay',
  'version-history-panel': 'overlay',
  'music-beat-panel': 'overlay',
  'context-menu': 'overlay',
  'menu-button': 'overlay',
  'infinite-canvas': 'rinkField',
  'track-timeline': 'data',
  'program-map': 'data',
  'music-waveform': 'data',
}

export function dataSurfacesForMaterial(material: Material): MaterialClass[] {
  return [...material.enabledOn]
}

export function isMaterialEnabledOn(material: Material, surface: MaterialClass): boolean {
  return material.enabledOn.includes(surface)
}

/** Glass/backdrop consumers that must map to a known class (CI surface-class-test). */
export const GLASS_BACKDROP_SELECTORS = [
  'FloatingPane',
  'StudioTopBar',
  'ProtocolPanel',
  'PathDrawHud',
  'MenuButton',
  'ChapterCreateDialog',
  'ChapterContextMenu',
  'AnnotationContextMenu',
  'RinkContextMenu',
  'RosterSuccessRateMenu',
  'VersionHistoryPanel',
  'MusicBeatPanel',
] as const

export const GLASS_BACKDROP_CLASS_MAP: Record<(typeof GLASS_BACKDROP_SELECTORS)[number], MaterialClass> =
  {
    FloatingPane: 'pane',
    StudioTopBar: 'chrome',
    ProtocolPanel: 'overlay',
    PathDrawHud: 'overlay',
    MenuButton: 'overlay',
    ChapterCreateDialog: 'overlay',
    ChapterContextMenu: 'overlay',
    AnnotationContextMenu: 'overlay',
    RinkContextMenu: 'overlay',
    RosterSuccessRateMenu: 'overlay',
    VersionHistoryPanel: 'overlay',
    MusicBeatPanel: 'overlay',
  }
