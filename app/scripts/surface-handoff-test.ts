/** Surface handoff helpers — reduced-motion + transition configs. */
import {
  HANDOFF_MIN_MS,
  prefersReducedSurfaceMotion,
  studioSurfaceIn,
} from '../src/lib/studio/surfaceHandoff'
import {
  WORDMARK_HANDOFF_BRANCHES,
  WORDMARK_HANDOFF_SOURCE,
  WORDMARK_HANDOFF_VIEWBOX,
} from '../src/lib/brand/wordmarkHandoffPaths'

function check(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

check(typeof prefersReducedSurfaceMotion() === 'boolean', 'prefersReducedSurfaceMotion is callable')
const cfg = studioSurfaceIn({} as Element)
check(typeof cfg.duration === 'number' && cfg.duration > 0, 'studioSurfaceIn has positive duration')
check(HANDOFF_MIN_MS >= 900, 'handoff min duration covers wordmark draw')

check(WORDMARK_HANDOFF_VIEWBOX === '-3.3142 -0.9837 6.5290 2.2964', 'handoff viewBox matches paths.svg')
check(WORDMARK_HANDOFF_BRANCHES.length === 1, 'handoff is single continuous stroke')
check(WORDMARK_HANDOFF_SOURCE === 'samples/paths.svg', 'handoff source documented')
check(WORDMARK_HANDOFF_BRANCHES.every((b) => b.d.startsWith('M ')), 'each branch starts with moveto')
check(WORDMARK_HANDOFF_BRANCHES[0].branch === 0, 'branches sorted by id')

console.log('[SUCCESS]: surface-handoff-test passed')
