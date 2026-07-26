/** Live studio chrome snapshot for rink placement (updated from App.svelte). */

import { writable } from 'svelte/store'

import type { DockLayoutState } from './dockLayout'
import type { PaneLayout } from './layout'
import type { PaneLayoutMode } from './studioConfig'

export interface StudioLayoutSnapshot {
  paneLayoutMode: PaneLayoutMode
  studioW: number
  studioH: number
  /** Studio container origin in viewport pixels (for menu gutter). */
  studioLeft: number
  studioTop: number
  dockState: DockLayoutState
  panes: PaneLayout
}

export const studioLayoutContext = writable<StudioLayoutSnapshot | null>(null)
