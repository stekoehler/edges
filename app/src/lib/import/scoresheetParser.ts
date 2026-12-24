/**
 * Parser for the "Judges Details per Skater" IJS-style protocol export (German-federation
 * competitions, confirmed consistent across multiple organizers/judge-panel sizes).
 *
 * Deliberately a two-stage pipeline: `scoresheetPdfText.ts` does PDF -> text lines (thin, not
 * unit-testable without a real PDF); everything here is a pure function over `string[]` so it's
 * fully testable with synthetic fixtures, never the real scoresheet PDFs.
 */

export interface ParsedElement {
  index: number
  code: string
  /** Raw "Info" column flag when present (e.g. "F" for fall) — distinct from a code's own
   *  rotation suffix (<<, <, q), which some sheets duplicate here and some don't. */
  infoFlag?: string
  baseValue: number
  goe: number
  /** One per judge column; null where the sheet shows "-" (no mark). */
  judgeMarks: (number | null)[]
  finalValue: number
}

export interface ParsedComponentRow {
  label: 'Composition' | 'Presentation' | 'Skating Skills'
  factor: number
  judgeMarks: number[]
  average: number
}

export interface ParsedScoresheet {
  competition?: string
  segment?: string
  printedAt?: string
  rank: number
  skaterName: string
  nation: string
  startingNumber: number
  tss: number
  tes: number
  pcs: number
  deductions: number
  elements: ParsedElement[]
  components: ParsedComponentRow[]
  warnings: string[]
}

export type OutcomeCategory = 'clean' | 'quarter' | 'under' | 'downgrade' | 'fall'

/** Rotation-outcome only — edge calls (e/!) are orthogonal to rotation and not classified here. */
export function classifyOutcome(el: Pick<ParsedElement, 'code' | 'infoFlag'>): OutcomeCategory {
  if (el.infoFlag?.includes('F')) return 'fall'
  if (el.code.includes('<<')) return 'downgrade'
  if (el.code.includes('<')) return 'under'
  if (el.code.includes('q')) return 'quarter'
  return 'clean'
}

/** Same person, whatever the order or capitals: "Muster MÜLLER" = "Müller Muster". */
export function isSameSkater(a: string, b: string): boolean {
  const key = (name: string) => name.toLocaleLowerCase('de').split(/\s+/).filter(Boolean).sort().join(' ')
  return key(a) !== '' && key(a) === key(b)
}

/**
 * Identifies a result so the same sheet is not counted twice. Leaves out the name (it is stored in
 * the athlete profile) and the print time (a reprint is the same result).
 */
export function scoresheetFingerprint(sheet: ParsedScoresheet): string {
  const text = JSON.stringify([
    sheet.competition,
    sheet.segment,
    sheet.startingNumber,
    sheet.tss,
    sheet.elements.map((e) => [e.code, e.goe, e.finalValue]),
  ])
  // FNV-1a: only has to tell one coach's sheets apart, not resist tampering.
  let hash = 0xcbf29ce484222325n
  for (const byte of new TextEncoder().encode(text)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n)
  }
  return hash.toString(16).padStart(16, '0')
}

const HEADER_ROW_RE =
  /^(\d+)\s+(.+?)\s+([A-Z]{3})\s+(\d+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/
const COMPONENT_LABELS = ['Composition', 'Presentation', 'Skating Skills'] as const

function isDecimalToken(tok: string | undefined): tok is string {
  return tok != null && /^-?\d+\.\d+$/.test(tok)
}

function isElementIndexToken(tok: string | undefined): boolean {
  return tok != null && /^\d{1,2}$/.test(tok)
}

function isElementCodeToken(tok: string | undefined): boolean {
  // Jump codes start with a rotation digit (1A, 2S, 1F+1T); spin/step codes start with a letter.
  return tok != null && /^[A-Za-z0-9][A-Za-z0-9+<>!*.]*$/.test(tok)
}

function parseElementRow(line: string, warnings: string[]): ParsedElement | null {
  const tokens = line.trim().split(/\s+/)
  if (tokens.length < 5) return null
  if (!isElementIndexToken(tokens[0]) || !isElementCodeToken(tokens[1])) return null

  const index = Number(tokens[0])
  const code = tokens[1]
  let cursor = 2

  let infoFlag: string | undefined
  while (cursor < 5 && tokens[cursor] != null && !isDecimalToken(tokens[cursor])) {
    infoFlag = infoFlag ? `${infoFlag} ${tokens[cursor]}` : tokens[cursor]
    cursor++
  }

  if (!isDecimalToken(tokens[cursor])) {
    warnings.push(`Element row ${index} (${code}): expected base value, got "${tokens[cursor]}"`)
    return null
  }
  const baseValue = Number(tokens[cursor])
  cursor++
  // "x" after the base value marks a jump in the second half of the program.
  if (/^x$/i.test(tokens[cursor] ?? '')) cursor++

  if (!isDecimalToken(tokens[cursor])) {
    warnings.push(`Element row ${index} (${code}): expected GOE, got "${tokens[cursor]}"`)
    return null
  }
  const goe = Number(tokens[cursor])
  cursor++

  const rest = tokens.slice(cursor)
  if (rest.length === 0) {
    warnings.push(`Element row ${index} (${code}): missing final value`)
    return null
  }
  const finalToken = rest[rest.length - 1]
  if (!isDecimalToken(finalToken)) {
    warnings.push(`Element row ${index} (${code}): final value "${finalToken}" not numeric`)
    return null
  }
  const finalValue = Number(finalToken)
  const judgeMarks = rest.slice(0, -1).map((t) => (t === '-' ? null : Number.isFinite(Number(t)) ? Number(t) : null))

  return { index, code, infoFlag, baseValue, goe, judgeMarks, finalValue }
}

function parseComponentRow(line: string): ParsedComponentRow | null {
  for (const label of COMPONENT_LABELS) {
    if (!line.startsWith(label)) continue
    const tokens = line.slice(label.length).trim().split(/\s+/).filter(Boolean)
    if (tokens.length < 2 || !isDecimalToken(tokens[0])) return null
    const factor = Number(tokens[0])
    const judgeMarks = tokens.slice(1).filter(isDecimalToken).map(Number)
    if (judgeMarks.length === 0) return null
    const average = judgeMarks.reduce((sum, v) => sum + v, 0) / judgeMarks.length
    return { label, factor, judgeMarks, average }
  }
  return null
}

interface SheetHeading {
  competition?: string
  segment?: string
  printedAt?: string
}

/** The page heading in `lines`: the competition on top, the segment just above "printed:". */
function parseHeading(lines: string[]): SheetHeading {
  const printedIdx = lines.findIndex((l) => l.startsWith('printed:'))
  if (printedIdx < 0) return { competition: lines.find((l) => l.length > 0) }
  return {
    competition: lines.find((l) => l.length > 0),
    segment: printedIdx > 0 ? lines[printedIdx - 1] : undefined,
    printedAt: lines[printedIdx].replace(/^printed:\s*/, ''),
  }
}

/**
 * Every skater in a protocol, each with only their own elements. A protocol usually lists the whole
 * group, so a skater's block runs from their header row to the next one. A page break repeats the
 * heading above the next skater; without one, the heading before still applies.
 */
export function parseScoresheets(lines: string[]): ParsedScoresheet[] {
  const trimmed = lines.map((l) => l.trim())
  const starts = trimmed.flatMap((l, i) => (HEADER_ROW_RE.test(l) ? [i] : []))
  if (starts.length === 0) return [parseSkaterBlock(trimmed, parseHeading(trimmed))]

  let heading = parseHeading(trimmed.slice(0, starts[0]))
  return starts.map((start, i) => {
    const block = trimmed.slice(start, starts[i + 1])
    const sheet = parseSkaterBlock(block, heading)
    const printedIdx = block.findIndex((l) => l.startsWith('printed:'))
    if (printedIdx > 0) {
      const own = parseHeading(block.slice(printedIdx - 1))
      heading = { competition: heading.competition, segment: own.segment, printedAt: own.printedAt }
    }
    return sheet
  })
}

function parseSkaterBlock(lines: string[], heading: SheetHeading): ParsedScoresheet {
  const warnings: string[] = []
  const { competition, segment, printedAt } = heading

  let header: ParsedScoresheet | null = null
  const elements: ParsedElement[] = []
  const components: ParsedComponentRow[] = []

  for (const line of lines) {
    if (!header) {
      const m = line.match(HEADER_ROW_RE)
      if (m) {
        header = {
          competition,
          segment,
          printedAt,
          rank: Number(m[1]),
          skaterName: m[2],
          nation: m[3],
          startingNumber: Number(m[4]),
          tss: Number(m[5]),
          tes: Number(m[6]),
          pcs: Number(m[7]),
          deductions: Number(m[8]),
          elements: [],
          components: [],
          warnings: [],
        }
        continue
      }
    }
    const el = parseElementRow(line, warnings)
    if (el) {
      elements.push(el)
      continue
    }
    const comp = parseComponentRow(line)
    if (comp) components.push(comp)
  }

  if (!header) {
    warnings.push('Could not find the skater/score header row — sheet does not match the expected format.')
    header = {
      competition,
      segment,
      printedAt,
      rank: 0,
      skaterName: '',
      nation: '',
      startingNumber: 0,
      tss: 0,
      tes: 0,
      pcs: 0,
      deductions: 0,
      elements: [],
      components: [],
      warnings: [],
    }
  }

  const tesSum = elements.reduce((sum, e) => sum + e.finalValue, 0)
  if (elements.length > 0 && Math.abs(tesSum - header.tes) > 0.05) {
    warnings.push(
      `Element values sum to ${tesSum.toFixed(2)} but the sheet's Total Element Score is ${header.tes.toFixed(2)} — possible parse error.`,
    )
  }
  const pcsSum = components.reduce((sum, c) => sum + c.average * c.factor, 0)
  if (components.length > 0 && Math.abs(pcsSum - header.pcs) > 0.1) {
    warnings.push(
      `Component average × factor sums to ~${pcsSum.toFixed(2)} but the sheet's PCS is ${header.pcs.toFixed(2)} — likely a rounding/trimmed-mean difference, not necessarily a parse error.`,
    )
  }

  return { ...header, elements, components, warnings }
}

const PRINTED_DATE_RE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/

/** The sheet's own "printed: DD.MM.YYYY HH:MM" line, German-formatted -> ISO date (no time). */
export function parseGermanPrintedDate(printedAt: string | undefined): string | null {
  if (!printedAt) return null
  const m = printedAt.match(PRINTED_DATE_RE)
  if (!m) return null
  const [, day, month, year] = m
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}
