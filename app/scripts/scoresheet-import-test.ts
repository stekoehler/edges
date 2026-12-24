/**
 * Line-parser against synthetic fixtures (never real scoresheets — see data-protection.md) +
 * roster-merge aggregation (incremental combine, manualOverride respected, combo decomposition,
 * zero-attempt exclusion, outcome classification).
 * Run: npx vite-node scripts/scoresheet-import-test.ts
 */
import {
  classifyOutcome,
  isSameSkater,
  parseScoresheets,
  scoresheetFingerprint,
} from '../src/lib/import/scoresheetParser'
import { mergeScoresheetIntoRoster } from '../src/lib/import/scoresheetRosterMerge'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'
import type { ParsedScoresheet } from '../src/lib/import/scoresheetParser'
import type { AthleteProfile, RosterEntry } from '../src/lib/types-athlete'

const parseScoresheetLines = (lines: string[]) => parseScoresheets(lines)[0]

let failed = 0
function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  } else {
    console.log(`[OK]: ${label}`)
  }
}

// --- Stage B parser: synthetic text lines, 3-judge and 5-judge panels, combo, downgrade, fall,
// zero-attempt spin, umlaut in name ---
const syntheticLines3Judge = [
  'SYNTHETIC OPEN CHAMPIONSHIPS 2026',
  'JUDGES DETAILS PER SKATER',
  'TEST CATEGORY FREE SKATING',
  'printed: 01.01.2026 00:00',
  '2 [skater] TST 7 19.54 8.27 11.27 0.00',
  '# Executed Elements',
  'Info Base',
  'Value GOE J1 J2 J3 Ref. Scores ofPanel',
  '1 2A 3.30 0.20 1 1 1 3.50',
  '2 1F+1T 0.90 0.05 1 1 1 0.95',
  '3 SSp 0.00 0.00 - - - 0.00',
  '4 3T< < 3.36 -0.50 -2 -2 -2 2.86',
  '5 CCoSpB F 1.70 -0.74 -4 -4 -5 0.96',
  '9.26 8.27',
  'Program Components Factor',
  'Composition 1.67 2.25 2.25 2.25',
  'Presentation 1.67 2.50 2.25 2.00',
  'Skating Skills 1.67 2.50 2.00 2.25',
  'Judges Total Program Component Score (factored) 11.00',
  'Deductions: 0.00',
]

const parsed3 = parseScoresheetLines(syntheticLines3Judge)
assert('parses header row', parsed3.rank === 2 && parsed3.tss === 19.54 && parsed3.pcs === 11.27)
assert('parses all 5 synthetic elements', parsed3.elements.length === 5)
assert('parses 3 component rows', parsed3.components.length === 3)
assert('no warnings on well-formed synthetic sheet', parsed3.warnings.length === 0)
assert('jump combo code preserved for classification', parsed3.elements[1].code === '1F+1T')
assert('under-rotation suffix parsed', parsed3.elements[3].code === '3T<')
assert('info flag captured for fall', parsed3.elements[4].infoFlag === 'F')
assert('zero-attempt element has null marks', parsed3.elements[2].judgeMarks.every((m) => m === null))

assert('classifyOutcome: clean jump', classifyOutcome(parsed3.elements[0]) === 'clean')
assert('classifyOutcome: under-rotation', classifyOutcome(parsed3.elements[3]) === 'under')
assert('classifyOutcome: fall via info flag', classifyOutcome(parsed3.elements[4]) === 'fall')
assert(
  'classifyOutcome: downgrade suffix beats under (order matters)',
  classifyOutcome({ code: '2T<<' }) === 'downgrade',
)

// Malformed line should warn, not throw or silently miscount.
const malformed = parseScoresheetLines([
  '2 [skater] TST 7 20.00 9.00 11.00 0.00',
  '1 2A 3.30 0.20 1 1 oops 3.50',
])
assert('malformed judge mark does not crash the parser', malformed.rank === 2)

// --- Roster merge: aggregation, manualOverride, combo decomposition ---
function emptyRoster(): AthleteProfile['roster'] {
  return { jumps: [], spins: [], steps: [] }
}

function sheet(elements: ParsedScoresheet['elements']): ParsedScoresheet {
  return {
    rank: 1,
    skaterName: '[skater]',
    nation: 'TST',
    startingNumber: 1,
    tss: 0,
    tes: 0,
    pcs: 0,
    deductions: 0,
    elements,
    components: [],
    warnings: [],
  }
}

const combo = sheet([
  { index: 1, code: '1F+1T', baseValue: 0.9, goe: 0.05, judgeMarks: [1, 1, 1], finalValue: 0.95 },
])
const comboResult = mergeScoresheetIntoRoster(emptyRoster(), [combo], '2026-01-01')
assert(
  'jump combo decomposes into two separate jump roster entries',
  comboResult.roster.jumps.some((e) => e.code === '1F') && comboResult.roster.jumps.some((e) => e.code === '1T'),
)

const zeroAttempt = sheet([
  { index: 1, code: 'SSp', baseValue: 0, goe: 0, judgeMarks: [null, null, null], finalValue: 0 },
])
const zeroResult = mergeScoresheetIntoRoster(emptyRoster(), [zeroAttempt], '2026-01-01')
assert('zero-attempt element excluded from roster', zeroResult.roster.spins.length === 0)
assert('zero-attempt element produces a warning', zeroResult.warnings.some((w) => w.includes('no attempt')))

// Two sheets, same jump code -> incremental aggregation.
const sheetA = sheet([{ index: 1, code: '2S', baseValue: 1.3, goe: 0.2, judgeMarks: [1, 1, 1], finalValue: 1.5 }])
const sheetB = sheet([{ index: 1, code: '2S', baseValue: 1.3, goe: -0.2, judgeMarks: [-1, -1, -1], finalValue: 1.1 }])
const twoSheetResult = mergeScoresheetIntoRoster(emptyRoster(), [sheetA, sheetB], '2026-01-01')
const twoSAEntry = twoSheetResult.roster.jumps.find((e) => e.code === '2S')!
assert('two observations aggregate to n=2', typeof twoSAEntry.expectedGOE === 'object' && twoSAEntry.expectedGOE.n === 2)
assert(
  'two observations average GOE correctly (0.2 and -0.2 -> 0)',
  typeof twoSAEntry.expectedGOE === 'object' && Math.abs(twoSAEntry.expectedGOE.value - 0) < 1e-6,
)
assert(
  'confidence is multi-sample at n=2',
  typeof twoSAEntry.expectedGOE === 'object' && twoSAEntry.expectedGOE.confidence === 'multi-sample',
)

// manualOverride respected — existing entry must not be touched.
const manualRoster: AthleteProfile['roster'] = {
  jumps: [{ code: '2S', successRate: 0.99, manualOverride: true } as RosterEntry],
  spins: [],
  steps: [],
}
const manualResult = mergeScoresheetIntoRoster(manualRoster, [sheetA], '2026-01-01')
const untouched = manualResult.roster.jumps.find((e) => e.code === '2S')!
assert('manualOverride entry successRate untouched', untouched.successRate === 0.99)
assert('manualOverride entry gets no expectedGOE from import', untouched.expectedGOE === undefined)
assert('manualOverride skip is reported', manualResult.skippedManualOverrideCodes.includes('2S'))

// Single observation -> single-sample confidence, correct successRate for a clean outcome.
const singleResult = mergeScoresheetIntoRoster(emptyRoster(), [sheetA], '2026-01-01')
const singleEntry = singleResult.roster.jumps.find((e) => e.code === '2S')!
assert('single observation is single-sample confidence', typeof singleEntry.expectedGOE === 'object' && singleEntry.expectedGOE.confidence === 'single-sample')
assert('single clean observation -> successRate 1.0', singleEntry.successRate === 1)

// --- One PDF, several skaters: each keeps their own elements ---
const twoSkaters = parseScoresheets([
  ...syntheticLines3Judge,
  '3 [skater two] TST 4 15.00 5.00 10.00 0.00',
  '# Executed Elements',
  '1 2F 1.80 0.10 1 0 0 1.90',
  '2 2Lz 2.10 1.00 3 3 3 3.10',
])
assert('two header rows give two sheets', twoSkaters.length === 2)
assert('first skater keeps only their own elements', twoSkaters[0].elements.length === 5)
assert('second skater keeps only their own elements', twoSkaters[1]?.elements.map((e) => e.code).join() === '2F,2Lz')
assert('second skater inherits the competition header', twoSkaters[1]?.segment === 'TEST CATEGORY FREE SKATING')
assert('no checksum warning when each skater is separate', twoSkaters.every((s) => s.warnings.length === 0))

const nextPage = parseScoresheets([
  ...syntheticLines3Judge,
  'SYNTHETIC OPEN CHAMPIONSHIPS 2026',
  'JUDGES DETAILS PER SKATER',
  'OTHER CATEGORY SHORT PROGRAM',
  'printed: 02.01.2026 00:00',
  '3 [skater two] TST 4 15.00 1.90 10.00 0.00',
  '1 2F 1.80 0.10 1 0 0 1.90',
])
assert('each skater takes the page heading above their own row', nextPage[1]?.segment === 'OTHER CATEGORY SHORT PROGRAM' && nextPage[0].segment === 'TEST CATEGORY FREE SKATING')

// --- Second-half "x" after the base value ---
const secondHalf = parseScoresheets([
  '1 [skater] TST 7 10.00 5.13 5.00 0.00',
  '5 2A 3.63 x 0.20 1 1 1 3.83',
  '6 2S 1.43 X -0.13 -1 -1 -1 1.30',
])[0]
assert('a jump marked x keeps its row', secondHalf.elements.map((e) => e.code).join() === '2A,2S')
assert('the x is not read as a mark', secondHalf.elements[0]?.baseValue === 3.63 && secondHalf.elements[0]?.goe === 0.2)

// --- Combination legs are judged one by one ---
function legOutcomes(code: string, infoFlag?: string) {
  const r = mergeScoresheetIntoRoster(
    emptyRoster(),
    [sheet([{ index: 1, code, infoFlag, baseValue: 5, goe: -1, judgeMarks: [-2, -2, -2], finalValue: 4 }])],
    '2026-01-01',
  )
  return Object.fromEntries(
    r.roster.jumps.map((e) => {
      const hit = Object.entries(e.outcomeDistribution ?? {}).find(([, v]) => typeof v === 'object' && v.value === 1)
      return [e.code, hit?.[0]]
    }),
  )
}
const firstLegUnder = legOutcomes('3Lz<+2T')
assert('< on the first leg marks the first jump', firstLegUnder['3Lz'] === 'under')
assert('and leaves the second jump clean', firstLegUnder['2T'] === 'clean')
const lastLegDown = legOutcomes('2F+2T<<', '<')
assert('<< on the last leg leaves the first jump clean', lastLegDown['2F'] === 'clean' && lastLegDown['2T'] === 'downgrade')
const fallInCombo = legOutcomes('2F+2T', 'F')
assert('a fall belongs to the last jump done', fallInCombo['2F'] === 'clean' && fallInCombo['2T'] === 'fall')
assert('edge call before the rotation call', legOutcomes('3F!<')['3F'] === 'under')
const sequence = legOutcomes('2S+2A+SEQ')
assert('a jump sequence is not dropped', sequence['2S'] === 'clean' && sequence['2A'] === 'clean')
const starred = parseScoresheets(['1 [skater] TST 7 10.00 3.10 5.00 0.00', '4 3T+COMBO+2T<* F 3.36 -0.26 -2 -2 -2 3.10'])[0]
assert('a row with an invalid * jump is read', starred.elements[0]?.code === '3T+COMBO+2T<*')

// --- A second import weighs the first by how many attempts it held ---
const attempt = (code: string) => ({ index: 1, code, baseValue: 1.3, goe: 0, judgeMarks: [0, 0, 0], finalValue: 1.3 })
const afterThree = mergeScoresheetIntoRoster(emptyRoster(), [1, 2, 3].map((tss) => ({ ...sheet([attempt('2S')]), tss })), '2026-01-01')
const afterFour = mergeScoresheetIntoRoster(afterThree.roster, [sheet([attempt('2S<')])], '2026-02-01')
assert('3 clean then 1 under-rotated is 75%, not 50%', afterFour.roster.jumps[0].successRate === 0.75)

// --- The same sheet twice ---
const print = scoresheetFingerprint(parsed3)
assert('a reprint of the same result is recognised', print === scoresheetFingerprint({ ...parsed3, printedAt: '09.09.2026 10:00' }))
assert('a different result is not', print !== scoresheetFingerprint(twoSkaters[1]))
assert('the fingerprint does not carry the name', !print.includes('skater'))
const doubled = mergeScoresheetIntoRoster(emptyRoster(), [parsed3, parsed3], '2026-01-01')
const twoA = doubled.roster.jumps.find((e) => e.code === '2A')
assert('the same sheet picked twice counts once', typeof twoA?.expectedGOE === 'object' && twoA.expectedGOE.n === 1)
const reloaded = normalizeAthleteProfile({ roster: emptyRoster(), provenance: { importedScoresheets: [print] } })
assert('imported sheets are remembered after a reload', reloaded.provenance?.importedScoresheets?.[0] === print)

// --- Whose sheet is it ---
assert('name order and capitals do not matter', isSameSkater('Muster MÜLLER', 'müller muster'))
assert('different names are different', !isSameSkater('Muster MÜLLER', 'Beispiel MÜLLER'))

if (failed > 0) {
  console.error(`\n${failed} check(s) failed.`)
  process.exit(1)
} else {
  console.log('\nAll checks passed.')
}
