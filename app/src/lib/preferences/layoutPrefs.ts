/** Dock + floating pane geometry persistence seam (WP-B B4). */

export const DOCK_LAYOUT_STORAGE_KEY = 'edges.studio.dock.v1'
export const PANE_LAYOUT_STORAGE_KEY = 'edges.studio.panes.v5'
export const LAYOUT_GEOMETRY_RESET_EVENT = 'edges:layout-geometry-reset'

export function readDockLayoutRaw(): string | null {
  try {
    return localStorage.getItem(DOCK_LAYOUT_STORAGE_KEY)
  } catch {
    return null
  }
}

export function writeDockLayoutRaw(json: string): void {
  try {
    localStorage.setItem(DOCK_LAYOUT_STORAGE_KEY, json)
  } catch {
    /* ignore quota errors */
  }
}

export function clearDockLayoutStorage(): void {
  try {
    localStorage.removeItem(DOCK_LAYOUT_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

export function readPaneLayoutRaw(): string | null {
  try {
    return localStorage.getItem(PANE_LAYOUT_STORAGE_KEY)
  } catch {
    return null
  }
}

export function writePaneLayoutRaw(json: string): void {
  try {
    localStorage.setItem(PANE_LAYOUT_STORAGE_KEY, json)
  } catch {
    /* ignore quota errors */
  }
}

export function clearPaneLayoutStorage(): void {
  try {
    localStorage.removeItem(PANE_LAYOUT_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}
