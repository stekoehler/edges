/**
 * Maintainer profile sign-off — local overlay on bundled profiles (WP-G4).
 * Bundled JSON is read-only in the app; review state persists in localStorage until
 * exported and committed to `data/profiles/*.json`.
 */

import { getLocalAuthorMarker } from '../package/localAuthor'

export type ProfileReviewStatus = 'pending' | 'signed_off'

export interface ProfileReview {
  status: ProfileReviewStatus
  signedOffAt?: string
  signedOffBy?: string
  fixtureIds?: string[]
  notes?: string
}

export const PROFILE_REVIEW_STORAGE_KEY = 'edges.compliance.profileReview.v1'

type ReviewStore = Record<string, ProfileReview>

function readStore(): ReviewStore {
  try {
    const raw = localStorage.getItem(PROFILE_REVIEW_STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as ReviewStore
  } catch {
    return {}
  }
}

function writeStore(store: ReviewStore): void {
  try {
    localStorage.setItem(PROFILE_REVIEW_STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* quota */
  }
}

/** Bundled profile field wins; local store fills gaps and overrides when present. */
export function effectiveProfileReview(
  profileId: string,
  bundled?: ProfileReview | null,
): ProfileReview {
  const local = readStore()[profileId]
  if (local) return local
  if (bundled?.status) return bundled
  return { status: 'pending' }
}

export function isProfileSignedOff(profileId: string, bundled?: ProfileReview | null): boolean {
  return effectiveProfileReview(profileId, bundled).status === 'signed_off'
}

export function saveProfileReview(profileId: string, review: ProfileReview): void {
  const store = readStore()
  store[profileId] = review
  writeStore(store)
}

export function signOffProfile(
  profileId: string,
  notes: string,
  fixtureIds: string[],
): ProfileReview {
  const review: ProfileReview = {
    status: 'signed_off',
    signedOffAt: new Date().toISOString(),
    signedOffBy: getLocalAuthorMarker(),
    fixtureIds,
    notes: notes.trim() || undefined,
  }
  saveProfileReview(profileId, review)
  return review
}

export function clearProfileReview(profileId: string): void {
  const store = readStore()
  delete store[profileId]
  writeStore(store)
}

export function listLocalProfileReviews(): ReviewStore {
  return { ...readStore() }
}
