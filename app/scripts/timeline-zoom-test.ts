/** Timeline zoom bounds + slider mapping. */

import {
  TIMELINE_ZOOM_MAX,
  TIMELINE_ZOOM_MIN,
  clampZoom,
  sliderFromZoom,
  visibleDuration,
  zoomFromSlider,
} from '../src/lib/studio/timelineView'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(TIMELINE_ZOOM_MIN === 0.25, 'min zoom 0.25')
assert(clampZoom(0.1) === 0.25, 'clamp below min')
assert(clampZoom(64) === TIMELINE_ZOOM_MAX, 'clamp above max')

const atMin = zoomFromSlider(0)
const atMax = zoomFromSlider(1)
assert(Math.abs(atMin - 0.25) < 1e-6, 'slider 0 → 0.25×')
assert(Math.abs(atMax - TIMELINE_ZOOM_MAX) < 1e-3, 'slider 1 → max')

assert(Math.abs(sliderFromZoom(0.25)) < 1e-6, '0.25× at slider min')
assert(visibleDuration(160, 0.25) === 640, '0.25× shows 4× program duration')

console.log('[SUCCESS]: timeline-zoom-test passed')
