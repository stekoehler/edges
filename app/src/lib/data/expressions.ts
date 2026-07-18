import catalogue from '@data/catalogues/catalogue.expressions.core.v1.json'
import manifest from '@data/manifest.json'

export type ExpressionFamily = 'skating_choreo' | 'body_pose' | 'theatrical_intent'

export type ExpressionAuthority =
  | 'isu_named'
  | 'mitf'
  | 'dance_derived'
  | 'curated'
  | 'coach_slang'

export type BodyZone = 'head' | 'torso' | 'arms' | 'free_leg'

export interface ExpressionToken {
  id: string
  family: ExpressionFamily
  label: string
  aliases?: string[]
  authority?: ExpressionAuthority
  zone?: BodyZone
  focus?: string
  containers?: string[]
  durationHintSec?: { min?: number; max?: number; default?: number }
}

export interface ExpressionsCatalogue {
  catalogueVersion: string
  catalogueId: string
  source?: { note?: string; authorities?: string[] }
  tokens: ExpressionToken[]
}

export type ExpressionPlacementMode = 'choreo' | 'pose' | 'theatrical'

export interface ExpressionBuildDetail {
  code: string
  mode: ExpressionPlacementMode
  expressionId: string
  durationSec: number
  focus?: string
}

const CORE = catalogue as ExpressionsCatalogue

const expressionModules = import.meta.glob('@data/catalogues/catalogue.expressions.*.json', {
  eager: true,
  import: 'default',
}) as Record<string, ExpressionsCatalogue>

type Manifest = {
  catalogues: Record<string, string>
  defaults?: { expressionsCatalogueId?: string }
}

const m = manifest as Manifest

function moduleByRelativePath(relative: string): ExpressionsCatalogue | null {
  const suffix = relative.replace(/^\/+/, '')
  for (const [path, mod] of Object.entries(expressionModules)) {
    if (path.endsWith(suffix) || path.includes(`/${suffix}`)) return mod
  }
  return null
}

export function resolveExpressionsCatalogue(
  catalogueId?: string,
): ExpressionsCatalogue {
  const id = catalogueId ?? m.defaults?.expressionsCatalogueId ?? CORE.catalogueId
  const rel = m.catalogues[id]
  if (rel) {
    const loaded = moduleByRelativePath(rel)
    if (loaded?.catalogueId === id || loaded?.tokens?.length) return loaded
  }
  return CORE
}

export function indexExpressions(cat: ExpressionsCatalogue): Map<string, ExpressionToken> {
  return new Map(cat.tokens.map((t) => [t.id, t]))
}

export function tokensByFamily(
  cat: ExpressionsCatalogue,
  family: ExpressionFamily,
): ExpressionToken[] {
  return cat.tokens.filter((t) => t.family === family)
}

export function expressionLabel(
  expressionId: string | undefined,
  cat = resolveExpressionsCatalogue(),
): string {
  if (!expressionId) return ''
  const token = cat.tokens.find((t) => t.id === expressionId)
  return token?.label ?? expressionId
}

export function defaultDurationForToken(token: ExpressionToken): number {
  return token.durationHintSec?.default ?? 3
}

export function placementModeForFamily(family: ExpressionFamily): ExpressionPlacementMode {
  if (family === 'skating_choreo') return 'choreo'
  if (family === 'body_pose') return 'pose'
  return 'theatrical'
}

export function eventDisplayLabel(
  event: { kind: string; label?: string; expressionId?: string; beat?: { intent?: string } },
  cat = resolveExpressionsCatalogue(),
): string {
  if (event.expressionId) return expressionLabel(event.expressionId, cat)
  if (event.kind === 'theatrical' && event.beat?.intent) {
    return expressionLabel(event.beat.intent, cat) || event.label || event.beat.intent
  }
  return event.label ?? event.kind
}

/** @deprecated Use resolveExpressionsCatalogue + tokensByFamily */
export const THEATRICAL_INTENT_OPTIONS = tokensByFamily(CORE, 'theatrical_intent').map((t) => ({
  id: t.id,
  label: t.label,
  focus: t.focus,
}))

export const THEATRICAL_FOCUS_OPTIONS = [
  { id: '', label: '—' },
  { id: 'audience', label: 'Audience' },
  { id: 'inward', label: 'Inward' },
  { id: 'upward', label: 'Upward' },
  { id: 'downstage', label: 'Downstage' },
  { id: 'partner', label: 'Partner' },
] as const

export function intentLabel(intentId: string): string {
  return expressionLabel(intentId)
}
