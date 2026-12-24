/**
 * 2026-27 ISU profile packs — singles (8) + pairs (4) axes resolve.
 * Run: npx vite-node scripts/profiles-pack-test.ts
 */
import { listRequirementsProfileIds, loadRequirementsProfile } from '../src/lib/data/registry'
import {
  DEFAULT_COMPETITION_SEASON,
  deriveRulesetProfile,
  type ProfileGender,
  type ProgramContextAxes,
} from '../src/lib/studio/rulesetResolver'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const expectedIds = new Set<string>()

for (const category of ['junior', 'senior'] as const) {
  for (const gender of ['ladies', 'men'] as ProfileGender[]) {
    for (const segment of ['short', 'free'] as const) {
      const seg = segment === 'short' ? 'sp' : 'fs'
      expectedIds.add(`isu.singles.${DEFAULT_COMPETITION_SEASON}.${category}.${gender}.${seg}`)
    }
  }
}

for (const category of ['junior', 'senior'] as const) {
  for (const segment of ['short', 'free'] as const) {
    const seg = segment === 'short' ? 'sp' : 'fs'
    expectedIds.add(`isu.pairs.${DEFAULT_COMPETITION_SEASON}.${category}.pairs.${seg}`)
  }
}

const registered = new Set(listRequirementsProfileIds())
for (const id of expectedIds) {
  assert(registered.has(id), `registered: ${id}`)
  const profile = loadRequirementsProfile(id)
  assert(profile?.season === DEFAULT_COMPETITION_SEASON, `${id} season`)
  const version = id.startsWith('isu.singles.') ? '1.1.0' : '1.0.0'
  assert(profile?.version === version, `${id} version`)
  assert(profile?.status === 'official', `${id} status`)
  assert(Boolean(profile?.source?.trim()), `${id} source`)
}

function assertDerives(axes: ProgramContextAxes, label: string) {
  assert(deriveRulesetProfile(axes) != null, `derive ${label}`)
}

for (const category of ['junior', 'senior'] as const) {
  for (const gender of ['ladies', 'men'] as ProfileGender[]) {
    for (const segment of ['short', 'free'] as const) {
      assertDerives(
        { discipline: 'singles', segment, category, gender, season: DEFAULT_COMPETITION_SEASON },
        `singles ${category} ${gender} ${segment}`,
      )
    }
  }
}

for (const category of ['junior', 'senior'] as const) {
  for (const segment of ['short', 'free'] as const) {
    assertDerives(
      {
        discipline: 'pairs',
        segment,
        category,
        gender: 'pairs',
        season: DEFAULT_COMPETITION_SEASON,
      },
      `pairs ${category} ${segment}`,
    )
  }
}

if (failed > 0) process.exit(1)
process.stdout.write(JSON.stringify({ ok: true, count: expectedIds.size }) + '\n')
