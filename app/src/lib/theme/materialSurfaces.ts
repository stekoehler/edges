/** Surface registry — glass/backdrop consumers and material tiers. */

import type { MaterialClass } from './material'
import type { MaterialTier } from './materialTiers'
import { SHELL_CLASS_BY_TIER } from './materialTiers'

export interface SurfaceDefinition {
  id: string
  component: string
  tier: MaterialTier
  shellClass: string
  programSacred: boolean
  enabledByDefault: MaterialClass
}

export const SURFACE_REGISTRY: SurfaceDefinition[] = [
  {
    id: 'studio-top-bar',
    component: 'StudioTopBar',
    tier: 'chrome',
    shellClass: SHELL_CLASS_BY_TIER.chrome,
    programSacred: false,
    enabledByDefault: 'chrome',
  },
  {
    id: 'floating-pane-header',
    component: 'FloatingPane',
    tier: 'paneHeader',
    shellClass: SHELL_CLASS_BY_TIER.paneHeader,
    programSacred: false,
    enabledByDefault: 'paneHeader',
  },
  {
    id: 'floating-pane-body',
    component: 'FloatingPane',
    tier: 'paneBody',
    shellClass: SHELL_CLASS_BY_TIER.paneBody,
    programSacred: false,
    enabledByDefault: 'pane',
  },
  {
    id: 'builder-design-bar',
    component: 'BuilderPane',
    tier: 'chrome',
    shellClass: SHELL_CLASS_BY_TIER.chrome,
    programSacred: false,
    enabledByDefault: 'chrome',
  },
  {
    id: 'athlete-context-tabs',
    component: 'AthletePane',
    tier: 'chrome',
    shellClass: SHELL_CLASS_BY_TIER.chrome,
    programSacred: false,
    enabledByDefault: 'chrome',
  },
  {
    id: 'timeline-row-label',
    component: 'TrackTimeline',
    tier: 'chrome',
    shellClass: SHELL_CLASS_BY_TIER.chrome,
    programSacred: false,
    enabledByDefault: 'chrome',
  },
  {
    id: 'path-draw-hud',
    component: 'PathDrawHud',
    tier: 'overlay',
    shellClass: SHELL_CLASS_BY_TIER.overlay,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'protocol-panel',
    component: 'ProtocolPanel',
    tier: 'paneBody',
    shellClass: SHELL_CLASS_BY_TIER.paneBody,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'menu-button',
    component: 'MenuButton',
    tier: 'overlay',
    shellClass: SHELL_CLASS_BY_TIER.overlay,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'chapter-create-dialog',
    component: 'ChapterCreateDialog',
    tier: 'overlay',
    shellClass: SHELL_CLASS_BY_TIER.overlay,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'note-create-dialog',
    component: 'NoteCreateDialog',
    tier: 'overlay',
    shellClass: SHELL_CLASS_BY_TIER.overlay,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'chapter-context-menu',
    component: 'ChapterContextMenu',
    tier: 'overlay',
    shellClass: SHELL_CLASS_BY_TIER.overlay,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'annotation-context-menu',
    component: 'AnnotationContextMenu',
    tier: 'overlay',
    shellClass: SHELL_CLASS_BY_TIER.overlay,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'rink-context-menu',
    component: 'RinkContextMenu',
    tier: 'overlay',
    shellClass: SHELL_CLASS_BY_TIER.overlay,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'roster-success-rate-menu',
    component: 'RosterSuccessRateMenu',
    tier: 'overlay',
    shellClass: SHELL_CLASS_BY_TIER.overlay,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'version-history-panel',
    component: 'VersionHistoryPanel',
    tier: 'overlay',
    shellClass: SHELL_CLASS_BY_TIER.overlay,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'music-beat-panel',
    component: 'MusicBeatPanel',
    tier: 'overlay',
    shellClass: SHELL_CLASS_BY_TIER.overlay,
    programSacred: false,
    enabledByDefault: 'overlay',
  },
  {
    id: 'infinite-canvas',
    component: 'InfiniteCanvas',
    tier: 'plain',
    shellClass: '',
    programSacred: true,
    enabledByDefault: 'rinkField',
  },
  {
    id: 'track-timeline-lanes',
    component: 'TrackTimeline',
    tier: 'plain',
    shellClass: '',
    programSacred: true,
    enabledByDefault: 'data',
  },
]

export const GLASS_BACKDROP_SELECTORS = [
  'FloatingPane',
  'StudioTopBar',
  'ProtocolPanel',
  'PathDrawHud',
  'MenuButton',
  'ChapterCreateDialog',
  'NoteCreateDialog',
  'ChapterContextMenu',
  'AnnotationContextMenu',
  'RinkContextMenu',
  'RosterSuccessRateMenu',
  'VersionHistoryPanel',
  'MusicBeatPanel',
  'BuilderPane',
  'AthletePane',
  'TrackTimeline',
] as const

export type GlassBackdropSelector = (typeof GLASS_BACKDROP_SELECTORS)[number]

export const GLASS_BACKDROP_CLASS_MAP: Record<GlassBackdropSelector, MaterialClass> = {
  FloatingPane: 'pane',
  StudioTopBar: 'chrome',
  ProtocolPanel: 'overlay',
  PathDrawHud: 'overlay',
  MenuButton: 'overlay',
  ChapterCreateDialog: 'overlay',
  NoteCreateDialog: 'overlay',
  ChapterContextMenu: 'overlay',
  AnnotationContextMenu: 'overlay',
  RinkContextMenu: 'overlay',
  RosterSuccessRateMenu: 'overlay',
  VersionHistoryPanel: 'overlay',
  MusicBeatPanel: 'overlay',
  BuilderPane: 'chrome',
  AthletePane: 'chrome',
  TrackTimeline: 'data',
}

export const SURFACE_CLASS_BINDINGS: Record<string, MaterialClass> = Object.fromEntries(
  SURFACE_REGISTRY.map((s) => [s.id, s.enabledByDefault]),
)

export function surfaceByComponent(component: string): SurfaceDefinition | undefined {
  return SURFACE_REGISTRY.find((s) => s.component === component)
}
