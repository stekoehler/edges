/** US display: period decimals, comma thousands (en-US). */

const usInteger = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
})

/** Format with fixed fraction digits (scores, PCS, GOE). */
export function formatDecimal(value: number, fractionDigits = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value)
}

/** Format with optional fraction digits; trims trailing zeros when max > min. */
export function formatNumber(
  value: number,
  options?: { minimumFractionDigits?: number; maximumFractionDigits?: number },
): string {
  const minimumFractionDigits = options?.minimumFractionDigits ?? 0
  const maximumFractionDigits = options?.maximumFractionDigits ?? minimumFractionDigits
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(value)
}

/** Whole numbers with thousands separators. */
export function formatInteger(value: number): string {
  return usInteger.format(value)
}

/** Parse user input — accepts US (1,234.56) or European decimal comma (7,25). */
export function parseDecimalInput(raw: string): number | null {
  const s = raw.trim()
  if (!s) return null

  const lastComma = s.lastIndexOf(',')
  const lastPeriod = s.lastIndexOf('.')

  let normalized = s
  if (lastComma >= 0 && lastPeriod >= 0) {
    const decimalSep = lastComma > lastPeriod ? ',' : '.'
    normalized =
      decimalSep === ','
        ? s.replace(/\./g, '').replace(',', '.')
        : s.replace(/,/g, '')
  } else if (lastComma >= 0) {
    const parts = s.split(',')
    normalized =
      parts.length === 2 && parts[1].length <= 2
        ? `${parts[0]}.${parts[1]}`
        : s.replace(/,/g, '')
  }

  const value = Number.parseFloat(normalized)
  return Number.isFinite(value) ? value : null
}
