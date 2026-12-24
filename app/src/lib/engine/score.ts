import type { ElementsCatalogue } from '../data/registry'
import { indexCatalogue, resolveElementsCatalogue } from '../data/registry'
import type { ProgramDocument } from '../types'
import { roundPoints } from './roundPoints'

/** Neutral planning GOE (−5…+5 scale) — set on draw; coaches edit in Protocol. */
export const DEFAULT_PLANNED_GOE = 0

type Tables = ReturnType<typeof indexCatalogue>

const cache = new Map<string, Tables>()

function tablesForDoc(doc: ProgramDocument): Tables | null {
  const cat = resolveElementsCatalogue(doc)
  if (!cat) return null
  const key = doc.ruleset?.sovTableId ?? 'default'
  if (!cache.has(key)) cache.set(key, indexCatalogue(cat))
  return cache.get(key)!
}

/** Share of base value kept: `<` or `e` alone, and both together. */
const REDUCED = 0.8
const REDUCED_TWICE = 0.6
/** `V` on a spin. */
const REDUCED_SPIN = 0.75
const GOE_STEP_SHARE = 0.1

/** Splits a jump into the clean code and its technical-panel signs, in whatever order they come. */
export function splitJumpSigns(code: string): { clean: string; signs: string } {
  const m = /^(\d?(?:Lo|Lz|Eu|T|S|F|A))([<!eq]*)$/.exec(code.trim())
  if (!m) return { clean: code, signs: '' }
  return { clean: m[1] === 'Eu' ? '1Eu' : m[1], signs: m[2] }
}

export function jumpValue(code: string, jump: Tables['JUMP']): number {
  const { clean, signs } = splitJumpSigns(code)
  const entry = jump[clean]
  if (!entry) return 0
  const wrongEdge = signs.includes('e')
  if (signs.includes('<<')) {
    const lower = `${entry.revolutions - 1}${clean.slice(1)}`
    const value = entry.downgradedValue ?? jump[lower]?.baseValue ?? 0
    return wrongEdge ? roundPoints(value * REDUCED) : value
  }
  const under = signs.includes('<')
  if (wrongEdge && under) return roundPoints(entry.baseValue * REDUCED_TWICE)
  if (wrongEdge || under) return roundPoints(entry.baseValue * REDUCED)
  return entry.baseValue
}

function comboParts(code: string): string[] {
  return code
    .replace('+SEQ', '')
    .split('+')
    .map((p) => p.trim())
}

export function comboValue(code: string, jump: Tables['JUMP']): number {
  return roundPoints(comboParts(code).reduce((sum, p) => sum + jumpValue(p, jump), 0))
}

function levelledElement(
  code: string,
  table: Tables['SPIN'],
  defaultLevel: string,
): { value: number; goeStep?: number } | null {
  for (const key of Object.keys(table).sort((a, b) => b.length - a.length)) {
    if (!code.startsWith(key)) continue
    const rest = code.slice(key.length)
    const reduced = rest.endsWith('V')
    const level = (reduced ? rest.slice(0, -1) : rest) || defaultLevel
    const value = table[key].levels[level] ?? 0
    return { value: reduced ? roundPoints(value * REDUCED_SPIN) : value, goeStep: table[key].goeStep }
  }
  return null
}

function levelledElementForTables(code: string, { SPIN, SEQ }: Tables) {
  // A choreographic spin has no levels, so a bare "ChSp" is its only one.
  return levelledElement(code, SPIN, code.startsWith('Ch') ? '1' : 'B') ?? levelledElement(code, SEQ, '1')
}

export function elementValueForTables(code: string, tables: Tables): number {
  const levelled = levelledElementForTables(code, tables)
  if (levelled) return levelled.value
  return code.includes('+') ? comboValue(code, tables.JUMP) : jumpValue(code, tables.JUMP)
}

/**
 * Points for a planned GOE (Comm 2786): 10% of base value per step, or the fixed step of a
 * choreographic element. A combination uses its most difficult jump, signs included (Rule 353).
 */
export function goePoints(
  code: string,
  goe: number,
  baseValue: number,
  doc: ProgramDocument,
): number {
  const tables = tablesForDoc(doc)
  const step = tables && levelledElementForTables(code, tables)?.goeStep
  if (step != null) return roundPoints(step * goe)
  const base =
    tables && code.includes('+')
      ? Math.max(...comboParts(code).map((p) => jumpValue(p, tables.JUMP)))
      : baseValue
  return roundPoints(base * GOE_STEP_SHARE * goe)
}

export function elementValue(code: string, doc: ProgramDocument): number | null {
  const tables = tablesForDoc(doc)
  if (!tables) return null
  return elementValueForTables(code, tables)
}

/** ISU catalogue display name for a protocol element code (jumps, spins, sequences, combos). */
export function elementDisplayName(code: string, doc: ProgramDocument): string {
  const cat = resolveElementsCatalogue(doc)
  if (!cat) return code

  if (code.includes('+')) {
    return code
      .replace('+SEQ', '')
      .split('+')
      .map((part) => elementDisplayName(part.trim(), doc))
      .join(' + ')
  }

  const jumpLookup = splitJumpSigns(code).clean

  const jump = cat.jumps.find((j) => j.code === jumpLookup)
  if (jump?.name) return jump.name

  for (const spin of [...cat.spins].sort((a, b) => b.code.length - a.code.length)) {
    if (!code.startsWith(spin.code)) continue
    const level = code.slice(spin.code.length)
    const base = spin.name ?? spin.code
    return level ? `${base} (level ${level})` : base
  }

  for (const seq of [...cat.sequences].sort((a, b) => b.code.length - a.code.length)) {
    if (!code.startsWith(seq.code)) continue
    const level = code.slice(seq.code.length)
    const base = seq.name ?? seq.code
    return level ? `${base} (level ${level})` : base
  }

  return code
}

// re-export type used by tests
export type { ElementsCatalogue }
