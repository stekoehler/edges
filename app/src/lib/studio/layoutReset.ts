/** Coach-triggered layout geometry reset (dock splits + floating pane positions). */

import { LAYOUT_GEOMETRY_RESET_EVENT } from '../preferences/layoutPrefs'
import { resetLayoutGeometryPreferences } from '../preferences/reset'

export { LAYOUT_GEOMETRY_RESET_EVENT }

export function requestLayoutGeometryReset(): void {
  resetLayoutGeometryPreferences()
}
