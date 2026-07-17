import type { ElementsCatalogue } from '../data/registry'
import { indexCatalogue, resolveElementsCatalogue } from '../data/registry'
import type { ProgramDocument } from '../types'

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

// re-export type used by tests
export type { ElementsCatalogue }
