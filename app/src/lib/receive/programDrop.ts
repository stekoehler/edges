/**
 * Dropping a `.edges` onto the app.
 *
 * Lives outside `studio/` on purpose: the landing page and the `/open` surface both use this, and
 * neither should be reaching into Studio internals to do it.
 *
 * The one non-obvious thing about HTML5 file drops: **the browser's default action is to navigate
 * to the dropped file.** Miss a `preventDefault` on either `dragover` or `drop` — anywhere the
 * event can reach, not just on the target — and the app is replaced by a download of the coach's
 * own program. So the window-level suppression below is load-bearing, not defensive noise.
 */

export const EDGES_EXTENSION = '.edges'

export interface ProgramDropHandlers {
  /** A `.edges` was dropped. */
  onFile: (file: File) => void
  /** Drag is over the target — for the "drop it here" affordance. */
  onDragChange?: (active: boolean) => void
  /** Something that is not a `.edges` was dropped, with a message to show the coach. */
  onReject?: (message: string) => void
}

/** MIME is unreliable for `.edges` — browsers report `application/zip`, or nothing at all. */
export function isEdgesFile(file: File): boolean {
  return file.name.toLowerCase().endsWith(EDGES_EXTENSION)
}

function firstEdgesFile(list: FileList | null | undefined): File | null {
  if (!list) return null
  for (const file of Array.from(list)) {
    if (isEdgesFile(file)) return file
  }
  return null
}

/**
 * Make `target` accept dropped programs. Returns a teardown.
 *
 * Every listener registered here is removed by that teardown — including the window-level ones,
 * which would otherwise keep swallowing drags for the rest of the session.
 */
export function installProgramDropTarget(
  target: HTMLElement | Document,
  handlers: ProgramDropHandlers,
): () => void {
  const win = typeof window !== 'undefined' ? window : null
  if (!win) return () => {}

  // dragenter/dragleave fire for every child element the cursor crosses, so a naive boolean
  // flickers the affordance on and off as the coach moves over the page. Counting entries and
  // exits is the standard fix.
  let depth = 0

  const setActive = (active: boolean) => {
    handlers.onDragChange?.(active)
  }

  const carriesFiles = (e: DragEvent): boolean => {
    const types = e.dataTransfer?.types
    return types ? Array.from(types).includes('Files') : false
  }

  const onWindowDragOver = (e: DragEvent) => {
    if (!carriesFiles(e)) return
    // Suppress the navigate-away default across the whole window, not just the target — a drop
    // that lands two pixels outside the target would otherwise blow the app away.
    e.preventDefault()
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
  }

  const onWindowDrop = (e: DragEvent) => {
    if (!carriesFiles(e)) return
    e.preventDefault()
    depth = 0
    setActive(false)
  }

  const onDragEnter = (e: DragEvent) => {
    if (!carriesFiles(e)) return
    e.preventDefault()
    depth++
    if (depth === 1) setActive(true)
  }

  const onDragLeave = (e: DragEvent) => {
    if (!carriesFiles(e)) return
    depth = Math.max(0, depth - 1)
    if (depth === 0) setActive(false)
  }

  const onDrop = (e: DragEvent) => {
    if (!carriesFiles(e)) return
    e.preventDefault()
    e.stopPropagation()
    depth = 0
    setActive(false)

    const files = e.dataTransfer?.files
    const file = firstEdgesFile(files)
    if (file) {
      handlers.onFile(file)
      return
    }
    handlers.onReject?.(
      files && files.length
        ? 'That is not an EDGES program — look for a file ending in .edges'
        : 'Nothing was dropped',
    )
  }

  win.addEventListener('dragover', onWindowDragOver)
  win.addEventListener('drop', onWindowDrop)
  target.addEventListener('dragenter', onDragEnter as EventListener)
  target.addEventListener('dragleave', onDragLeave as EventListener)
  target.addEventListener('drop', onDrop as EventListener)

  return () => {
    win.removeEventListener('dragover', onWindowDragOver)
    win.removeEventListener('drop', onWindowDrop)
    target.removeEventListener('dragenter', onDragEnter as EventListener)
    target.removeEventListener('dragleave', onDragLeave as EventListener)
    target.removeEventListener('drop', onDrop as EventListener)
    depth = 0
  }
}
