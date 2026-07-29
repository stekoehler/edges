/** Surface handoff helpers — reduced-motion + transition configs. */
import {
  HANDOFF_MIN_MS,
  prefersReducedSurfaceMotion,
  studioSurfaceIn,
} from '../src/lib/studio/surfaceHandoff'
import {
  WORDMARK_TRACE_D,
  WORDMARK_TRACE_PATH_LENGTH,
  WORDMARK_TRACE_QA,
  WORDMARK_TRACE_VIEWBOX,
} from '../src/lib/brand/wordmarkTracePath'

function check(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

check(typeof prefersReducedSurfaceMotion() === 'boolean', 'prefersReducedSurfaceMotion is callable')
const cfg = studioSurfaceIn({} as Element)
check(typeof cfg.duration === 'number' && cfg.duration > 0, 'studioSurfaceIn has positive duration')
check(HANDOFF_MIN_MS >= 900, 'handoff min duration covers wordmark draw')

check(WORDMARK_TRACE_D.startsWith('M '), 'wordmark trace path starts with moveto')
check(WORDMARK_TRACE_D.includes('C '), 'wordmark trace path has cubic segments')
check(WORDMARK_TRACE_PATH_LENGTH > 1500, 'wordmark trace path length plausible')
check(WORDMARK_TRACE_VIEWBOX === '0 0 1000 280', 'wordmark trace viewBox matches brand asset')
check(WORDMARK_TRACE_QA.skeletonCoverage >= 0.85, 'wordmark trace skeleton coverage gate')
check(WORDMARK_TRACE_QA.meanDistancePx <= 2, 'wordmark trace mean distance gate')

const startMatch = WORDMARK_TRACE_D.match(/^M\s+([\d.]+)\s+([\d.]+)/)
check(Boolean(startMatch), 'wordmark trace has parseable start')
const startX = Number(startMatch![1])
check(startX < 1000 * 0.12, 'wordmark trace starts at left entry')

console.log('[SUCCESS]: surface-handoff-test passed')
