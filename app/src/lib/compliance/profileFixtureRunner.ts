/**
 * Run bundled gold fixtures against a requirements profile in the browser (WP-G4).
 */

import { checkCompliance, isCompliant } from '../engine/compliance'
import { loadRequirementsProfile } from '../data/registry'
import type { Finding, ProgramDocument } from '../types'

import jlSpLegal from '@data/fixtures/example.junior-ladies-sp.json'
import brokenAxel from '@data/fixtures/broken/broken-single-axel.json'
import brokenChoreo from '@data/fixtures/broken/broken-choreo-seq-missing-spin.json'
import brokenSpin from '@data/fixtures/broken/broken-duplicate-spin-overlong.json'

export interface ProfileFixtureRun {
  fixtureId: string
  label: string
  findings: Finding[]
  compliant: boolean
  expectCompliant: boolean
  passed: boolean
}

export interface ProfileFixtureSuiteResult {
  profileId: string
  runs: ProfileFixtureRun[]
  allPassed: boolean
}

/** The 2025-26 reference program with the elements Rule 611 prescribes for 2026-27 juniors. */
const JL_SP_2026_27_CODES: Record<string, string> = {
  '3Lz+3T': '3Lo+3T',
  '3Lo': '3Lz',
  FSSp4: 'FCSp4',
}

function withJuniorSp2026Elements(doc: ProgramDocument): ProgramDocument {
  return {
    ...doc,
    events: doc.events.map((e) =>
      e.element
        ? { ...e, element: { ...e.element, code: JL_SP_2026_27_CODES[e.element.code] ?? e.element.code } }
        : e,
    ),
  }
}

/** Profiles with mapped gold programs in repo fixtures. */
const FIXTURE_SUITE: Record<
  string,
  { legal: { id: string; label: string; doc: ProgramDocument }; adversarial: { id: string; label: string; doc: ProgramDocument; expectCompliant: boolean }[] }
> = {
  'isu.singles.2025-26.junior.ladies.sp': {
    legal: {
      id: 'legal-jl-sp-2025-26',
      label: 'Reference JL SP (legal)',
      doc: jlSpLegal as ProgramDocument,
    },
    adversarial: [
      {
        id: 'adv-jl-sp-axel',
        label: 'Broken: single axel',
        doc: brokenAxel as ProgramDocument,
        expectCompliant: false,
      },
      {
        id: 'adv-jl-sp-choreo',
        label: 'Broken: choreo seq + missing spin',
        doc: brokenChoreo as ProgramDocument,
        expectCompliant: false,
      },
      {
        id: 'adv-jl-sp-spin-duration',
        label: 'Broken: duplicate spin + overlong',
        doc: brokenSpin as ProgramDocument,
        expectCompliant: false,
      },
    ],
  },
  'isu.singles.2026-27.junior.ladies.sp': {
    legal: {
      id: 'legal-jl-sp-2026-27',
      label: 'Reference JL SP (legal, 2026-27 elements)',
      doc: {
        ...withJuniorSp2026Elements(jlSpLegal as ProgramDocument),
        ruleset: {
          id: 'isu.singles.2026-27.junior.ladies.sp',
          sovTableId: 'isu.comm2786.sov.2026-27',
        },
      },
    },
    adversarial: [
      {
        id: 'adv-jl-sp-axel',
        label: 'Broken: single axel',
        doc: {
          ...(brokenAxel as ProgramDocument),
          ruleset: { id: 'isu.singles.2026-27.junior.ladies.sp' },
        },
        expectCompliant: false,
      },
    ],
  },
}

export function profileHasGoldFixtures(profileId: string): boolean {
  return profileId in FIXTURE_SUITE
}

function runOne(
  profileId: string,
  fixtureId: string,
  label: string,
  doc: ProgramDocument,
  expectCompliant: boolean,
): ProfileFixtureRun {
  const profile = loadRequirementsProfile(profileId)
  const patched: ProgramDocument = {
    ...doc,
    ruleset: { ...doc.ruleset, id: profileId, mode: 'manual' },
  }
  const findings = profile ? checkCompliance(patched, profile) : []
  const compliant = profile ? isCompliant(findings) : false
  const passed = profile != null && compliant === expectCompliant
  return { fixtureId, label, findings, compliant, expectCompliant, passed }
}

export function runProfileFixtureSuite(profileId: string): ProfileFixtureSuiteResult | null {
  const suite = FIXTURE_SUITE[profileId]
  if (!suite) return null

  const runs: ProfileFixtureRun[] = [
    runOne(profileId, suite.legal.id, suite.legal.label, suite.legal.doc, true),
    ...suite.adversarial.map((a) =>
      runOne(profileId, a.id, a.label, a.doc, a.expectCompliant),
    ),
  ]

  return {
    profileId,
    runs,
    allPassed: runs.every((r) => r.passed),
  }
}

export function fixtureIdsForProfile(profileId: string): string[] {
  const suite = FIXTURE_SUITE[profileId]
  if (!suite) return []
  return [suite.legal.id, ...suite.adversarial.map((a) => a.id)]
}
