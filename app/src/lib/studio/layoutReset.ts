/** Coach-triggered layout geometry reset (dock splits + floating pane positions). */

import { defaultDockLayout, saveDockLayout } from './dockLayout'
import { clearPaneLayoutStorage } from './layout'

export const LAYOUT_GEOMETRY_RESET_EVENT = 'edges:layout-geometry-reset'

export function requestLayoutGeometryReset(): void {
  saveDockLayout(defaultDockLayout())
  clearPaneLayoutStorage()
  window.dispatchEvent(new CustomEvent(LAYOUT_GEOMETRY_RESET_EVENT))
}
