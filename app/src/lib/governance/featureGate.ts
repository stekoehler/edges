/** Construction vs personalized — explicit tags enforced by the gate. */

import type { AthleteProfile } from '../types-athlete'
import { hasPersonalizationConsent } from './consent'

export type FeatureClass = 'construction' | 'personalized'

export const FEATURE = {
  PROGRAM_SCORE: 'construction',
  COMPLIANCE: 'construction',
  PATH_PHYSICS: 'construction',
  ICE_COVERAGE: 'construction',
  ROSTER_GREYOUT: 'construction',
  PCS_BASELINE: 'construction',
  ATHLETE_IDENTITY: 'personalized',
  ROSTER_REPERTOIRE: 'personalized',
  ROSTER_SUCCESS_RATES: 'personalized',
  OPTIMIZER: 'personalized',
  TRAJECTORY: 'personalized',
  STRETCH_FLOORS: 'personalized',
} as const satisfies Record<string, FeatureClass>

export type FeatureId = keyof typeof FEATURE

export type GateResult =
  | { allowed: true }
  | { allowed: false; feature: FeatureId; reason: string }

export class ConsentRequiredError extends Error {
  readonly feature: FeatureId

  constructor(feature: FeatureId, athleteLabel: string) {
    super(`Consent required for ${athleteLabel}`)
    this.name = 'ConsentRequiredError'
    this.feature = feature
  }
}

export function featureClass(feature: FeatureId): FeatureClass {
  return FEATURE[feature]
}

export function checkFeatureGate(
  feature: FeatureId,
  profile: AthleteProfile | null | undefined,
): GateResult {
  if (FEATURE[feature] === 'construction') {
    return { allowed: true }
  }
  if (!hasPersonalizationConsent(profile)) {
    const label = profile?.label ?? 'athlete'
    return {
      allowed: false,
      feature,
      reason: `Consent required for ${label}`,
    }
  }
  return { allowed: true }
}

export function requirePersonalization(
  feature: FeatureId,
  profile: AthleteProfile | null | undefined,
): asserts profile is AthleteProfile {
  const result = checkFeatureGate(feature, profile)
  if (!result.allowed) {
    throw new ConsentRequiredError(result.feature, profile?.label ?? 'athlete')
  }
}

export function personalizationAllowed(
  feature: FeatureId,
  profile: AthleteProfile | null | undefined,
): boolean {
  return checkFeatureGate(feature, profile).allowed
}
