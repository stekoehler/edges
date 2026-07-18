import type { ElementsCatalogue } from '../data/registry'
import { indexCatalogue, resolveElementsCatalogue } from '../data/registry'
import type { ProgramDocument } from '../types'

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

export function jumpValue(code: string, jump: Tables['JUMP']): number {
  let sign = ''
  for (const s of ['<<', '<']) {
    if (code.endsWith(s)) {
      sign = s
      code = code.slice(0, -s.length)
      break
    }
  }
  if (code.endsWith('e') || code.endsWith('!')) code = code.slice(0, -1)
  if (code.endsWith('q')) code = code.slice(0, -1)

  const base = jump[code]?.baseValue ?? 0
  if (sign === '<<') {
    const rev = jump[code]?.revolutions ?? 0
    if (rev > 1) {
      const lower = code.replace(String(rev), String(rev - 1))
      return jump[lower]?.baseValue ?? 0
    }
    return 0
  }
  if (sign === '<') return Math.round(base * 0.8 * 100) / 100
  return base
}

export function comboValue(code: string, jump: Tables['JUMP']): number {
  const parts = code.replace('+SEQ', '').split('+')
  return Math.round(parts.reduce((sum, p) => sum + jumpValue(p, jump), 0) * 100) / 100
}

export function elementValueForTables(
  code: string,
  { JUMP, SPIN, SEQ }: Tables,
): number {
  for (const k of Object.keys(SPIN).sort((a, b) => b.length - a.length)) {
    if (code.startsWith(k)) {
      const lvl = code.slice(k.length) || 'B'
      return SPIN[k].levels[lvl] ?? 0
    }
  }
  for (const k of Object.keys(SEQ)) {
    if (code.startsWith(k)) {
      const lvl = code.slice(k.length) || '1'
      return SEQ[k].levels[lvl] ?? 0
    }
  }
  if (code.includes('+')) return comboValue(code, JUMP)
  return jumpValue(code, JUMP)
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

  let jumpLookup = code
  for (const s of ['<<', '<']) {
    if (jumpLookup.endsWith(s)) {
      jumpLookup = jumpLookup.slice(0, -s.length)
      break
    }
  }
  if (jumpLookup.endsWith('e') || jumpLookup.endsWith('!')) jumpLookup = jumpLookup.slice(0, -1)
  if (jumpLookup.endsWith('q')) jumpLookup = jumpLookup.slice(0, -1)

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
