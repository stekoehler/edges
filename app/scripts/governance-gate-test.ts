import { expandedJumpKeys } from '../src/lib/studio/jumpRoster'
import {
  consentStatement,
  grantConsent,
  hasPersonalizationConsent,
  normalizeConsent,
  revokeConsent,
  validateAthleteConsent,
} from '../src/lib/governance/consent'
import {
  checkFeatureGate,
  personalizationAllowed,
  requirePersonalization,
  ConsentRequiredError,
} from '../src/lib/governance/featureGate'
import {
  MIN_ATHLETE_AGE,
  normalizeAthleteAge,
  normalizeAthleteProfile,
  normalizeImportedAthleteProfile,
  type AthleteProfile,
} from '../src/lib/types-athlete'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL] ${label}`)
    failed++
  }
}

const baseRoster = {
  jumps: [{ code: '3Lz', successRate: 0.7, enabled: true }],
  spins: [],
  steps: [],
}

function profile(overrides: Partial<AthleteProfile> = {}): AthleteProfile {
  return normalizeAthleteProfile({
    athleteId: 'test',
    label: 'Test Skater',
    discipline: 'singles',
    roster: baseRoster,
    ...overrides,
  })
}

const noConsent = profile()
assert('absent consent ⇒ none', !hasPersonalizationConsent(noConsent))

const granted = grantConsent(profile(), 'test-coach')
assert('grant sets status granted', hasPersonalizationConsent(granted))
assert('grant writes attestation', granted.provenance?.consent?.attestation?.append_only === true)
assert(
  'grant statement names athlete',
  (granted.provenance?.consent?.attestation?.statement ?? '').includes('Test Skater'),
)

const revoked = revokeConsent(granted)
assert('revoke clears active attestation', !hasPersonalizationConsent(revoked))
assert('revoke preserves history', (revoked.provenance?.consent?.history?.length ?? 0) === 1)

const regrant = grantConsent(revoked, 'test-coach-2')
assert('re-grant appends history', (regrant.provenance?.consent?.history?.length ?? 0) === 1)

assert('normalizeConsent rejects granted without attestation', normalizeConsent({ status: 'granted' }).status === 'none')

const imported = normalizeImportedAthleteProfile(
  grantConsent(profile(), 'file-coach'),
)
assert('import strips consent', !hasPersonalizationConsent(imported))

assert('construction always allowed', checkFeatureGate('PROGRAM_SCORE', noConsent).allowed)
assert('design grey-out allowed without consent', personalizationAllowed('ROSTER_GREYOUT', noConsent))
assert('PCS baseline allowed without consent', personalizationAllowed('PCS_BASELINE', noConsent))
// Identity (the athlete's name) is construction, not personalization — consent hard-gates
// known-elements features (roster, land rates, optimizer), never just knowing whose program it is.
assert('identity allowed without consent', personalizationAllowed('ATHLETE_IDENTITY', noConsent))
assert('identity allowed with consent', personalizationAllowed('ATHLETE_IDENTITY', granted))
assert('repertoire blocked without consent', !personalizationAllowed('ROSTER_REPERTOIRE', noConsent))
assert('land-rates blocked without consent', !personalizationAllowed('ROSTER_SUCCESS_RATES', noConsent))

const keysBlocked = expandedJumpKeys(noConsent.roster.jumps)
const keysAllowed = expandedJumpKeys(granted.roster.jumps)
assert('roster keys still readable without consent', keysBlocked.has('3Lz'))
assert('roster keys still readable with consent', keysAllowed.has('3Lz'))

let threw = false
try {
  requirePersonalization('OPTIMIZER', noConsent)
} catch (e) {
  threw = e instanceof ConsentRequiredError
}
assert('optimizer require throws without consent', threw)

assert('validate rejects granted without attestation', validateAthleteConsent({
  ...profile(),
  provenance: { consent: { status: 'granted' } },
}).length > 0)

assert('validate accepts granted + attestation', validateAthleteConsent(granted).length === 0)

assert('consent statement is stable shape', consentStatement('Anna').includes("Anna's data"))

assert('age below minimum rejected', normalizeAthleteAge(4) === undefined)
assert('age at minimum accepted', normalizeAthleteAge(MIN_ATHLETE_AGE) === MIN_ATHLETE_AGE)
assert(
  'profile load strips sub-minimum age',
  normalizeAthleteProfile({ ...profile(), age: 3 }).age === undefined,
)

if (failed > 0) {
  console.error(`[ERROR]: ${failed} governance gate test(s) failed`)
  process.exit(1)
}

console.log('[OK]: governance gate tests passed')
