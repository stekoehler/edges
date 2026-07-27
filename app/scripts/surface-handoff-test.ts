/** Surface handoff helpers — reduced-motion + transition configs. */
import {
  HANDOFF_MIN_MS,
  prefersReducedSurfaceMotion,
  studioSurfaceIn,
} from '../src/lib/studio/surfaceHandoff'

function check(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

check(typeof prefersReducedSurfaceMotion() === 'boolean', 'prefersReducedSurfaceMotion is callable')
const cfg = studioSurfaceIn({} as Element)
check(typeof cfg.duration === 'number' && cfg.duration > 0, 'studioSurfaceIn has positive duration')
check(HANDOFF_MIN_MS >= 300, 'handoff min duration is bounded')

console.log('[SUCCESS]: surface-handoff-test passed')
