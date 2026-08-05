/** Per-athlete consent — gates personalization, not program construction. */

import { randomId } from '../crypto/randomId'
import type { AthleteProfile } from '../types-athlete'

export type ConsentStatus = 'granted' | 'none'

export interface ConsentAttestation {
  attestedBy: string
  statement: string
  timestampUtc: string
  append_only: true
}

export interface AthleteConsent {
  status: ConsentStatus
  attestation?: ConsentAttestation
  /** Prior grants — append-only; never overwrite. */
  history?: ConsentAttestation[]
}

const ATTESTOR_KEY = 'edges.governance.attestorId'

export function consentStatus(profile: AthleteProfile | null | undefined): ConsentStatus {
  return profile?.provenance?.consent?.status ?? 'none'
}

export function hasPersonalizationConsent(profile: AthleteProfile | null | undefined): boolean {
  return consentStatus(profile) === 'granted'
}

export function consentAttestation(
  profile: AthleteProfile | null | undefined,
): ConsentAttestation | undefined {
  return profile?.provenance?.consent?.attestation
}

export function getAttestorId(): string {
  try {
    let id = localStorage.getItem(ATTESTOR_KEY)
    if (!id) {
      id = `device-${randomId()}`
      localStorage.setItem(ATTESTOR_KEY, id)
    }
    return id
  } catch {
    return 'coach-device'
  }
}

export function consentStatement(athleteLabel: string, asOf = new Date()): string {
  const date = asOf.toISOString().slice(0, 10)
  return `I confirm documented consent to use ${athleteLabel}'s data as of ${date}`
}

/** Shown when a feature is locked — tells the coach exactly how to unlock. */
export const CONSENT_UNLOCK_HINT =
  'Obtain documented consent from the athlete (or guardian), then open the Config tab and log the attestation under Personalization consent.'

export function grantConsent(
  profile: AthleteProfile,
  attestedBy = getAttestorId(),
  asOf = new Date(),
): AthleteProfile {
  const attestation: ConsentAttestation = {
    attestedBy,
    statement: consentStatement(profile.label, asOf),
    timestampUtc: asOf.toISOString(),
    append_only: true,
  }
  const existing = profile.provenance?.consent
  const history = [
    ...(existing?.history ?? []),
    ...(existing?.attestation ? [existing.attestation] : []),
  ]
  return {
    ...profile,
    provenance: {
      ...profile.provenance,
      lastUpdated: asOf.toISOString(),
      consent: {
        status: 'granted',
        attestation,
        ...(history.length ? { history } : {}),
      },
    },
  }
}

export function revokeConsent(profile: AthleteProfile): AthleteProfile {
  const existing = profile.provenance?.consent
  const history = [
    ...(existing?.history ?? []),
    ...(existing?.attestation ? [existing.attestation] : []),
  ]
  return {
    ...profile,
    provenance: {
      ...profile.provenance,
      lastUpdated: new Date().toISOString(),
      consent: {
        status: 'none',
        ...(history.length ? { history } : {}),
      },
    },
  }
}

export function normalizeConsent(raw: AthleteConsent | undefined): AthleteConsent {
  if (!raw || raw.status !== 'granted') {
    return { status: 'none' }
  }
  if (!raw.attestation) {
    return { status: 'none' }
  }
  return {
    status: 'granted',
    attestation: raw.attestation,
    ...(raw.history?.length ? { history: raw.history } : {}),
  }
}

export function validateAthleteConsent(profile: AthleteProfile): string[] {
  const errors: string[] = []
  const consent = profile.provenance?.consent
  if (!consent) return errors
  if (consent.status !== 'granted' && consent.status !== 'none') {
    errors.push(`invalid consent.status: ${consent.status}`)
  }
  if (consent.status === 'granted' && !consent.attestation) {
    errors.push('consent.status granted requires attestation')
  }
  if (consent.attestation && consent.status !== 'granted') {
    errors.push('consent.attestation present but status is not granted')
  }
  return errors
}
