/** Rink marker zoom coupling multiplier. */

import { rinkMarkerZoomMultiplier, RINK_MARKER_ZOOM_COUPLING_DEFAULT } from '../src/lib/studio/rinkMarkerZoom'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(rinkMarkerZoomMultiplier(1, 0) === 1, 'coupling 0 at 1×')
assert(rinkMarkerZoomMultiplier(4, 0) === 1, 'coupling 0 at 4×')
assert(rinkMarkerZoomMultiplier(1, 0.5) === 1, 'coupling 0.5 at 1× stays 1')
const at4Half = rinkMarkerZoomMultiplier(4, 0.5)
assert(Math.abs(at4Half - 2) < 1e-9, 'coupling 0.5 at 4× is sqrt(4)=2')
assert(Math.abs(rinkMarkerZoomMultiplier(4, 1) - 4) < 1e-9, 'coupling 1 at 4× is full zoom')

assert(RINK_MARKER_ZOOM_COUPLING_DEFAULT === 0.3, 'default coupling is 0.3')

console.log('[SUCCESS]: rink-marker-zoom-test passed')
