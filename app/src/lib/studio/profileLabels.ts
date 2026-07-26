/**
 * Coach-facing labels for requirements profiles — non-technical copy for library rows.
 */

import { loadRequirementsProfile, type RequirementsProfile } from '../data/registry'
import { formatSeasonShort } from './rulesetResolver'

const CATEGORY_LABELS: Record<string, string> = {
  grassroots: 'Grassroots',
  juvenile: 'Juvenile',
  'pre-novice': 'Pre-novice',
  novice: 'Novice',
  'basic-novice': 'Basic Novice',
  'advanced-novice': 'Advanced Novice',
  'intermediate-novice': 'Intermediate Novice',
  junior: 'Junior',
  senior: 'Senior',
}

const GENDER_LABELS: Record<string, string> = {
  ladies: 'Women',
  men: 'Men',
  pairs: 'Pairs',
  ice_dance: 'Ice Dance',
}

const SEGMENT_LABELS: Record<string, string> = {
  short: 'Short Program',
  free: 'Free Skate',
  show: 'Show',
}

function titleCaseToken(token: string): string {
  if (!token) return ''
  return token.charAt(0).toUpperCase() + token.slice(1).replace(/-/g, ' ')
}

/** Friendly label from a loaded requirements profile. */
export function friendlyProfileLabel(profile: RequirementsProfile): string {
  const category =
    CATEGORY_LABELS[profile.category ?? ''] ??
    (profile.category ? titleCaseToken(profile.category) : '')
  const gender = GENDER_LABELS[profile.gender ?? ''] ?? profile.gender ?? ''
  const segment = SEGMENT_LABELS[profile.segment ?? ''] ?? profile.segment ?? ''
  const season = profile.season ? formatSeasonShort(profile.season) : ''
  return [category, gender, segment, season].filter(Boolean).join(' · ')
}

/** Resolve a profile id to a coach-facing label; falls back to a readable id fragment. */
export function friendlyRequirementsProfileLabel(profileId: string | undefined): string | undefined {
  if (!profileId?.trim()) return undefined
  const profile = loadRequirementsProfile(profileId)
  if (profile) return friendlyProfileLabel(profile)
  return humanizeProfileId(profileId)
}

function humanizeProfileId(profileId: string): string {
  const tail = profileId.split('.').slice(-4).join(' ')
  return tail
    .replace(/\bsp\b/gi, 'Short Program')
    .replace(/\bfs\b/gi, 'Free Skate')
    .replace(/\bladies\b/gi, 'Women')
    .replace(/\bmen\b/gi, 'Men')
    .replace(/-/g, ' ')
}
