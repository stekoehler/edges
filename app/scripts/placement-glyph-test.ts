/**
 * Rink glyph classification — expressive vs step vs spin.
 * Run: npx vite-node scripts/placement-glyph-test.ts
 */
import { markerGlyphForEvent } from '../src/lib/studio/placement'
import type { ProgramEvent } from '../src/lib/types'

function elementEv(code: string, type: string): ProgramEvent {
  return {
    id: 't',
    kind: 'element',
    time: { startSec: 0 },
    element: { code, type },
  }
}

function kindEv(kind: ProgramEvent['kind'], extra: Partial<ProgramEvent> = {}): ProgramEvent {
  return {
    id: 't',
    kind,
    time: { startSec: 0 },
    ...extra,
  }
}

const cases: Array<{ label: string; event: ProgramEvent; want: string }> = [
  { label: 'jump', event: elementEv('3Lz', 'triple_jump'), want: 'jump' },
  { label: 'spin', event: elementEv('CSSp4', 'spin'), want: 'spin' },
  { label: 'step StSq', event: elementEv('StSq4', 'step_sequence'), want: 'step' },
  { label: 'step Cho', event: elementEv('Cho4', 'step_sequence'), want: 'expressive' },
  { label: 'ChSq', event: elementEv('ChSq4', 'step_sequence'), want: 'expressive' },
  { label: 'theatrical', event: kindEv('theatrical'), want: 'expressive' },
  { label: 'choreo', event: kindEv('choreo'), want: 'expressive' },
  { label: 'pose', event: kindEv('pose'), want: 'pose' },
  { label: 'generic element', event: elementEv('USp4', 'unknown'), want: 'element' },
  { label: 'transition', event: kindEv('transition'), want: 'step' },
]

let failed = 0
for (const { label, event, want } of cases) {
  const got = markerGlyphForEvent(event)
  if (got !== want) {
    console.error(`[FAIL] ${label}: want ${want}, got ${got}`)
    failed++
  }
}

if (failed) {
  console.error(`[ERROR] ${failed} glyph case(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS] placement-glyph-test passed')
