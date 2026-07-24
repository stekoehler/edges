/**
 * WP-F — bundled requirements profiles expose version/status and load through registry.
 * Run: npx vite-node scripts/requirements-profile-schema-test.ts
 */
import {
  listRequirementsProfileIds,
  listRequirementsProfiles,
  type RequirementsProfileStatus,
} from '../src/lib/data/registry'

const VERSION_RE = /^\d+\.\d+\.\d+$/
const STATUSES = new Set<RequirementsProfileStatus>([
  'official',
  'community',
  'derived',
  'local',
])

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const profiles = listRequirementsProfiles()
assert(profiles.length > 0, 'at least one requirements profile is registered')

for (const profile of profiles) {
  assert(Boolean(profile.profileId), 'profileId required')
  assert(VERSION_RE.test(profile.version), `${profile.profileId}: version semver`)
  assert(STATUSES.has(profile.status), `${profile.profileId}: status enum`)
  assert(Boolean(profile.source?.trim()), `${profile.profileId}: source citation`)
  assert(profile.durationSec.target > 0, `${profile.profileId}: duration target`)
  assert(profile.durationSec.toleranceSec >= 0, `${profile.profileId}: duration tolerance`)
}

const ids = listRequirementsProfileIds()
assert(ids.length === profiles.length, 'registry ids match loaded profiles')

process.stdout.write(
  JSON.stringify({ ok: true, count: profiles.length, schema: 'requirements.schema.json' }) + '\n',
)
