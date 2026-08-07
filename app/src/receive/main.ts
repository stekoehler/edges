/**
 * The receive surface — `/open`.
 *
 * One job: take a `.edges` a coach was sent and get it in front of her in Studio, with as little
 * ceremony as the browser allows. She may never have heard of EDGES, so this page asks for
 * nothing — no folder, no account, no permission — and shows her the program first.
 *
 * The handoff into Studio is a stash in the browser's own storage plus a navigation. There is no
 * upload and no fetch of program content: the bytes never leave the device, which is what keeps
 * the claim on the privacy page literally true. `receive-no-egress-test.ts` enforces that.
 *
 * Framework-free on purpose — a stranger downloads a drop target, not the Studio bundle. The
 * markup in open/index.html paints before this module has finished loading.
 *
 * On importing storage directly rather than through the `documentStorage` seam: the seam exists to
 * give Studio one place for persistence. Pulling the whole facade in here would drag the document
 * engine, packer and library into a page whose entire job is "write these bytes, then navigate."
 */

import './receive.css'
import { installProgramDropTarget, isEdgesFile } from '../lib/receive/programDrop'
import { stashIncomingProgram } from '../lib/document/storage/incomingProgram'

const STUDIO_URL = '/studio/'

const root = document.querySelector<HTMLElement>('[data-receive]')
const zone = document.querySelector<HTMLElement>('[data-drop-zone]')
const input = document.querySelector<HTMLInputElement>('[data-file-input]')
const statusEl = document.querySelector<HTMLElement>('[data-status]')

let busy = false

/**
 * Warm the page she is about to land on, while she is still finding her file.
 *
 * Added from script rather than as a `<link>` in the HTML: Vite's build treats `href` on a link
 * tag as an asset to resolve and bundle, and `/studio/` is a directory, which fails the build.
 *
 * This saves the HTML round trip and lets the browser discover the Studio chunks sooner. It is not
 * a fully warm bundle — the hashed chunk names are not knowable from here — just a head start.
 */
function prefetchStudio(): void {
  const link = document.createElement('link')
  link.rel = 'prefetch'
  link.href = STUDIO_URL
  document.head.appendChild(link)
}

function setStatus(message: string, kind: 'info' | 'error' = 'info'): void {
  if (!statusEl) return
  statusEl.textContent = message
  statusEl.dataset.kind = kind
}

/**
 * Hand the program to Studio.
 *
 * `location.replace` rather than `assign` deliberately: the stash is consumed on arrival, so a
 * Back button returning here would land on a page whose file has already been taken — an empty
 * screen with no explanation.
 */
async function handOff(file: File): Promise<void> {
  if (busy) return
  busy = true
  root?.setAttribute('data-busy', 'true')
  setStatus(`Opening ${file.name}…`)

  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    await stashIncomingProgram(bytes, file.name)
    window.location.replace(STUDIO_URL)
  } catch (err) {
    busy = false
    root?.removeAttribute('data-busy')
    // She just handed us a file; silence would read as the page ignoring her.
    setStatus(
      err instanceof Error && err.message
        ? `Could not open that file — ${err.message}`
        : 'Could not open that file. It may not be an EDGES program.',
      'error',
    )
  }
}

if (zone) {
  installProgramDropTarget(zone, {
    onFile: (file) => void handOff(file),
    onDragChange: (active) => {
      zone.dataset.dragging = active ? 'true' : 'false'
    },
    onReject: (message) => setStatus(message, 'error'),
  })
}

prefetchStudio()

input?.addEventListener('change', () => {
  const file = input.files?.[0]
  if (!file) return
  if (!isEdgesFile(file)) {
    setStatus('That is not an EDGES program — look for a file ending in .edges', 'error')
    input.value = ''
    return
  }
  void handOff(file)
})
