<script lang="ts">
  import type { HelpTabId } from '../../studio/helpShell'
  import '../help/helpProse.css'

  interface Props {
    onNavigate: (tab: HelpTabId) => void
  }
  let { onNavigate }: Props = $props()
</script>

<div class="help-prose">
  <p class="lede">
    This is the workflow EDGES is built for: you finish (or pause) planning, send one file, the
    other coach opens it without re-entering everything.
  </p>

  <h3>Before you send</h3>
  <ol>
    <li>
      <strong>Save or export</strong> your program as <code>.edges</code> from Studio (File →
      Export, or save to your vault).
    </li>
    <li>
      Confirm the package includes what the receiver needs: program layout and timeline, notes
      and annotations, ruleset/compliance context, and music (optional — only if you embedded
      audio in the package).
    </li>
  </ol>

  <h3>Send the file</h3>
  <p>Use whatever you already use to share files with coaches — email attachment, AirDrop, Google Drive/iCloud/Dropbox/club shared folder, or a USB stick at the boards.</p>
  <p class="help-note">EDGES does not host your program. The <code>.edges</code> file is the faithful artifact.</p>

  <h3>PDF handoff sheet (no software required)</h3>
  <p>If the other coach will not install or open EDGES:</p>
  <ol>
    <li>In Studio, open <strong>File → Download handoff sheet (PDF)</strong>.</li>
    <li>
      Optional: toggle <strong>Direction arrows on paths</strong> (on by default) to show glide
      direction on the map.
    </li>
    <li>Send the PDF like any other document (email, AirDrop, print at the boards).</li>
  </ol>
  <p>
    The PDF is a portrait document — EDGES header, athlete and program name, then per-chapter
    sections (chapter title and time range), each with a linked pane: sequence table on the left,
    chapter rink map on the right. It is lossy — use <code>.edges</code> when the receiver can
    open EDGES.
  </p>

  <h3>Receiver opens .edges (full fidelity)</h3>
  <ol>
    <li>Open EDGES in a browser.</li>
    <li>On the Library screen, click <strong>Open .edges…</strong> (or use the File menu).</li>
    <li>Select the file you sent.</li>
  </ol>
  <p>They get your program — elements, timing, notes, paths, compliance snapshot — not a PDF reconstruction.</p>

  <h3>Verify the handoff (recommended)</h3>
  <p>After your first real send: export on machine A, open on machine B in a different browser (or a colleague's laptop), and spot-check element order, times, notes, map paths, and the compliance badge. If something didn't survive, that's a bug — the whole thesis is faithful transmission.</p>

  <h3>Troubleshooting</h3>
  <table>
    <thead>
      <tr><th>Issue</th><th>What to try</th></tr>
    </thead>
    <tbody>
      <tr><td>Browser won't save to disk</td><td>Use the download fallback; Safari/Firefox show honest "not saved to file" states</td></tr>
      <tr><td>File won't open</td><td>Confirm the extension is <code>.edges</code> and the file isn't corrupted</td></tr>
      <tr><td>Music missing</td><td>Audio is optional in the package; the receiver may need the track separately</td></tr>
    </tbody>
  </table>

  <h3>Related</h3>
  <ul class="help-links">
    <li>
      <button type="button" class="help-link-btn" onclick={() => onNavigate('what-is-edges')}>
        What is EDGES?
      </button>
    </li>
    <li>
      <button
        type="button"
        class="help-link-btn"
        onclick={() => onNavigate('privacy-and-licensing')}
      >
        Privacy and licensing
      </button>
    </li>
  </ul>
</div>
