/**
 * Season-boundary detection for DEU domestic levels — a *suggestion* helper, not an authority.
 * The app has no athlete birthdate, only a historical level recorded at a past competition, so
 * this can never compute an exact current level — it detects that a season (Stichtag) boundary
 * has passed and offers a starting-point suggestion for the coach to confirm or correct.
 *
 * Sourced from DfBestDKBEK Nr. 4 (Altersbedingungen), Endfassung 30.09.2024 — see
 * data/catalogues/age-groups.deu.json's `eligibility` blocks for the primary-source references.
 */
import { listLevelsForJurisdiction, type AgeGroupLevelEntry } from './ageGroupResolver'

/** DEU's own progression track only — "young-adult" is a parallel entry point, not a rung on it. */
const DEU_PROGRESSION_IDS = [
  'novice-u8',
  'novice-u10',
  'pre-advanced-novice',
  'advanced-novice',
  'jugendklasse',
  'juniorenklasse',
  'meisterklasse',
]

/** Order matters — check more specific phrases (pre-advanced novice) before their substrings. */
const SEGMENT_LEVEL_PATTERNS: { pattern: RegExp; levelId: string }[] = [
  { pattern: /\bU8\b/i, levelId: 'novice-u8' },
  { pattern: /\bU10\b/i, levelId: 'novice-u10' },
  { pattern: /PRE[- ]?ADVANCED NOVICE/i, levelId: 'pre-advanced-novice' },
  { pattern: /ADVANCED NOVICE/i, levelId: 'advanced-novice' },
  { pattern: /JUGEND/i, levelId: 'jugendklasse' },
  { pattern: /JUNIOR/i, levelId: 'juniorenklasse' },
  { pattern: /\b(MEISTER|SENIOR)\b/i, levelId: 'meisterklasse' },
  { pattern: /YOUNG ADULT|ERWACHSENE/i, levelId: 'young-adult' },
]

/** Best-effort match against a scoresheet's free-text segment/category line. Null when nothing
 *  in the known DEU ladder is recognizable — never a guess, just no signal. */
export function detectDeuLevelFromSegment(segment: string | undefined): string | null {
  if (!segment) return null
  for (const { pattern, levelId } of SEGMENT_LEVEL_PATTERNS) {
    if (pattern.test(segment)) return levelId
  }
  return null
}

export interface LevelAdvancementSuggestion {
  historicalLevelId: string
  historicalLevelLabel: string
  historicalStichtagIso: string
  currentStichtagIso: string
  seasonsPassed: number
  /** Pre-selected starting guess for a picker — always coach-confirmable, never auto-applied. */
  suggestedLevelId: string | null
  suggestedLevelLabel: string | null
  note: string
}

/** July 1 immediately at-or-before `date`, per DfBestDKBEK Nr. 4's Stichtag rule. */
function stichtagFor(date: Date): Date {
  const year = date.getUTCFullYear()
  const july1 = new Date(Date.UTC(year, 6, 1))
  return date.getTime() >= july1.getTime() ? july1 : new Date(Date.UTC(year - 1, 6, 1))
}

export function deuProgressionLevels(): AgeGroupLevelEntry[] {
  const all = listLevelsForJurisdiction('deu')
  return DEU_PROGRESSION_IDS.map((id) => all.find((l) => l.id === id)).filter(
    (l): l is AgeGroupLevelEntry => l != null,
  )
}

/**
 * Given a level recorded at a past DEU competition, suggest whether the coach should re-check
 * the athlete's current level — and a rough starting guess if so. Only meaningful for the DEU
 * progression track (novice-u8 through meisterklasse); returns null for anything else (e.g.
 * young-adult, or a level DEU itself doesn't independently source — see the catalogue's
 * `eligibility.seasonRule` note on those entries).
 */
export function suggestDeuLevelReview(
  historicalLevelId: string,
  scoresheetDateIso: string,
  asOf: Date = new Date(),
): LevelAdvancementSuggestion | null {
  const levels = deuProgressionLevels()
  const idx = levels.findIndex((l) => l.id === historicalLevelId)
  if (idx === -1) return null

  const scoresheetDate = new Date(scoresheetDateIso)
  if (Number.isNaN(scoresheetDate.getTime())) return null

  const historicalStichtag = stichtagFor(scoresheetDate)
  const currentStichtag = stichtagFor(asOf)
  const seasonsPassed = Math.round(
    (currentStichtag.getTime() - historicalStichtag.getTime()) / (365.25 * 24 * 3600 * 1000),
  )

  const historicalLabel = levels[idx].label

  if (seasonsPassed <= 0) {
    return {
      historicalLevelId,
      historicalLevelLabel: historicalLabel,
      historicalStichtagIso: historicalStichtag.toISOString().slice(0, 10),
      currentStichtagIso: currentStichtag.toISOString().slice(0, 10),
      seasonsPassed: 0,
      suggestedLevelId: null,
      suggestedLevelLabel: null,
      note: 'Same competition season as today — the level is unlikely to have changed.',
    }
  }

  const sourced = Boolean(levels[idx].eligibility?.byGender)
  const suggestedIdx = Math.min(idx + seasonsPassed, levels.length - 1)
  const suggested = sourced ? levels[suggestedIdx] : null

  return {
    historicalLevelId,
    historicalLevelLabel: historicalLabel,
    historicalStichtagIso: historicalStichtag.toISOString().slice(0, 10),
    currentStichtagIso: currentStichtag.toISOString().slice(0, 10),
    seasonsPassed,
    suggestedLevelId: suggested?.id ?? null,
    suggestedLevelLabel: suggested?.label ?? null,
    note: sourced
      ? `Recorded as ${historicalLabel} in a season that's now ${seasonsPassed} season${seasonsPassed === 1 ? '' : 's'} past — no birthdate on file, so this is a starting guess (one rung per season passed), not a computed fact. Confirm or adjust below.`
      : `Recorded as ${historicalLabel} in a prior season. This level's exact DEU age cutoff isn't independently sourced (it defers to ISU rules) — confirm the current level manually.`,
  }
}
