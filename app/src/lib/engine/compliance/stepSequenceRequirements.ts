/** Step sequence turn preset requirements — code-only on compiled turns (v1). */

import turnPresetsData from '@data/compliance/turn-presets.json'
import type { RequirementsProfile } from '../../data/registry'
import type { Finding, ProgramDocument } from '../../types'
import { scoredElements } from '../complianceHelpers'
import { childTurnsForSequence, turnCodeFromEvent } from '../stepSequence'

export interface TurnPreset {
  label: string
  matchCode: string
  handbookNote?: string
}

type PresetRegistry = { presets: Record<string, TurnPreset> }

export function loadTurnPresets(): Record<string, TurnPreset> {
  return (turnPresetsData as PresetRegistry).presets ?? {}
}

function linkedTurnCodes(doc: ProgramDocument, containerId: string): string[] {
  return childTurnsForSequence(doc.events, containerId)
    .map(turnCodeFromEvent)
    .filter(Boolean)
}

export function evaluateStepSequenceRequirements(
  doc: ProgramDocument,
  profile: RequirementsProfile,
): Finding[] {
  const stepRule = profile.sequences?.stepSequence
  if (!stepRule?.requiredTurnPresets?.length) return []

  const findings: Finding[] = []
  const ok = (message: string) => findings.push({ status: 'PASS', message, source: 'base' })
  const fail = (message: string) => findings.push({ status: 'FAIL', message, source: 'base' })
  const warn = (message: string) => findings.push({ status: 'WARN', message, source: 'base' })

  const presets = loadTurnPresets()
  const containers = scoredElements(doc).filter((e) => e.element?.type === 'step_sequence')
  const need = stepRule.count ?? 0

  if (containers.length < need) {
    fail(`Step sequence — ${containers.length} present; profile requires ${need}.`)
    return findings
  }

  const coverage = stepRule.coverage ?? 'allInOne'
  if (coverage === 'acrossSequences') {
    // Phase 3 — schema present; evaluator deferred
    return findings
  }

  for (const container of containers.slice(0, need)) {
    const code = container.element?.code ?? 'StSq'
    const turns = linkedTurnCodes(doc, container.id)
    if (turns.length === 0) {
      warn(`Step sequence not compiled — link turns to verify feature requirements (${code}).`)
      continue
    }

    const missing: string[] = []
    for (const presetId of stepRule.requiredTurnPresets) {
      const preset = presets[presetId]
      if (!preset) {
        warn(`Step sequence — unknown turn preset ${presetId}.`)
        continue
      }
      if (!turns.includes(preset.matchCode)) {
        missing.push(preset.label)
      }
    }

    if (missing.length) {
      fail(`Step sequence — ${missing.join(' and ')} missing from compiled turns.`)
      continue
    }

    const labels = stepRule.requiredTurnPresets
      .map((id) => presets[id]?.label ?? id)
      .join(' + ')
    ok(`Step sequence — ${labels} present in compiled turns (edge not verified).`)
  }

  return findings
}
