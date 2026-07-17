import { JUMP, SEQ, SPIN } from './catalogue'

export function jumpValue(code: string): number {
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

  const base = JUMP[code]?.baseValue ?? 0
  if (sign === '<<') {
    const rev = JUMP[code]?.revolutions ?? 0
    if (rev > 1) {
      const lower = code.replace(String(rev), String(rev - 1))
      return JUMP[lower]?.baseValue ?? 0
    }
    return 0
  }
  if (sign === '<') return Math.round(base * 0.8 * 100) / 100
  return base
}

export function comboValue(code: string): number {
  const parts = code.replace('+SEQ', '').split('+')
  return Math.round(parts.reduce((sum, p) => sum + jumpValue(p), 0) * 100) / 100
}

export function elementValue(code: string): number {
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
  if (code.includes('+')) return comboValue(code)
  return jumpValue(code)
}
