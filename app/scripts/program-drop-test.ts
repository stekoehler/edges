/**
 * Dropping a .edges onto the app.
 * Run: npx vite-node scripts/program-drop-test.ts
 *
 * The assertion that matters most is `preventDefault`. A browser's default action for a dropped
 * file is to navigate to it — miss that call and dropping a program replaces the running app with a
 * download of the coach's own file. It fails silently and only on a real browser, so it is pinned
 * here rather than left to manual testing.
 *
 * Uses happy-dom (already a devDependency) for a real DOM with real event dispatch.
 */

import { Window } from 'happy-dom'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const win = new Window({ url: 'https://edges-studio.com/open' })
const g = globalThis as Record<string, unknown>
// programDrop reads the ambient window/document, so install happy-dom's before importing it.
g.window = win
g.document = win.document
g.HTMLElement = win.HTMLElement
g.Event = win.Event
g.File = win.File

const { installProgramDropTarget, isEdgesFile } = await import('../src/lib/receive/programDrop')

/** A DragEvent stand-in — happy-dom has no DataTransfer, and we only need `types` and `files`. */
function dragEvent(type: string, files: File[], carriesFiles = true) {
  const e = new win.Event(type, { bubbles: true, cancelable: true }) as unknown as {
    dataTransfer: unknown
    defaultPrevented: boolean
  }
  ;(e as unknown as Record<string, unknown>).dataTransfer = {
    types: carriesFiles ? ['Files'] : ['text/plain'],
    files,
    dropEffect: '',
  }
  return e as unknown as Event
}

function edgesFile(name: string) {
  return new win.File([new Uint8Array([1, 2, 3])], name) as unknown as File
}

function main() {
  const zone = win.document.createElement('div')
  win.document.body.appendChild(zone)

  const dropped: string[] = []
  const rejected: string[] = []
  const dragStates: boolean[] = []

  const stop = installProgramDropTarget(zone as unknown as HTMLElement, {
    onFile: (file) => dropped.push(file.name),
    onDragChange: (active) => dragStates.push(active),
    onReject: (message) => rejected.push(message),
  })

  // --- The default must be suppressed, or the app navigates away --------------------------------
  const over = dragEvent('dragover', [])
  win.window.dispatchEvent(over as never)
  check('window dragover default is prevented', over.defaultPrevented)

  const strayDrop = dragEvent('drop', [edgesFile('elsewhere.edges')])
  win.window.dispatchEvent(strayDrop as never)
  check('a drop outside the target still prevents default', strayDrop.defaultPrevented)

  // --- A dropped .edges reaches the handler -----------------------------------------------------
  zone.dispatchEvent(dragEvent('dragenter', []) as never)
  check('dragenter reports the drag started', dragStates.at(-1) === true)

  const good = dragEvent('drop', [edgesFile('anna-sp.edges')])
  zone.dispatchEvent(good as never)
  check('dropped .edges is handed over', dropped.at(-1) === 'anna-sp.edges')
  check('drop default is prevented', good.defaultPrevented)
  check('drag affordance is cleared after the drop', dragStates.at(-1) === false)

  // --- Anything else is refused, out loud -------------------------------------------------------
  zone.dispatchEvent(dragEvent('drop', [edgesFile('holiday.jpg')]) as never)
  check('a non-.edges file is not opened', dropped.length === 1)
  check('a non-.edges file says so', rejected.length === 1)

  // --- Dragging text around the page must not arm anything --------------------------------------
  const textDrag = dragEvent('dragover', [], false)
  win.window.dispatchEvent(textDrag as never)
  check('a text drag is ignored entirely', !textDrag.defaultPrevented)

  // --- Nested elements must not flicker the affordance ------------------------------------------
  dragStates.length = 0
  zone.dispatchEvent(dragEvent('dragenter', []) as never)
  zone.dispatchEvent(dragEvent('dragenter', []) as never) // crossing a child
  zone.dispatchEvent(dragEvent('dragleave', []) as never) // leaving that child
  check('crossing children does not drop the affordance', dragStates.at(-1) === true)
  check('affordance toggled once, not per element', dragStates.filter((s) => s).length === 1)

  // --- Teardown actually detaches, including the window-level listeners --------------------------
  stop()
  const afterStop = dragEvent('dragover', [])
  win.window.dispatchEvent(afterStop as never)
  check('teardown removes the window listener', !afterStop.defaultPrevented)

  zone.dispatchEvent(dragEvent('drop', [edgesFile('late.edges')]) as never)
  check('teardown removes the target listener', dropped.length === 1)

  // --- Extension matching, not MIME -------------------------------------------------------------
  check('.edges is recognised', isEdgesFile(edgesFile('a.edges')))
  check('.EDGES is recognised too', isEdgesFile(edgesFile('A.EDGES')))
  check('a zip is not an EDGES program', !isEdgesFile(edgesFile('a.zip')))

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: program-drop-test passed')
}

main()
