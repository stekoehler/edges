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
    EDGES is a choreography planning tool for figure skating coaches. You lay out a program on
    the rink, time it to music, check compliance, and write coaching notes — then hand the whole
    plan to another coach as a single file.
  </p>

  <h3>The handoff problem</h3>
  <p>
    Coaches exchange programs constantly: club to club, choreographer to coach, coach to coach at
    competitions. Today that usually means PDFs, screenshots, voice memos, and half-remembered
    verbal walkthroughs. The receiving coach rebuilds the plan from fragments. Details get lost —
    timing, notes, compliance context, path geometry.
  </p>
  <p>
    EDGES treats the <strong>program document</strong> as the standard. One file (<code>.edges</code>)
    carries the layout, timeline, notes, rules context, and optional audio reference. The other
    coach opens it in EDGES and sees what you saw.
  </p>

  <h3>What EDGES does</h3>
  <ul>
    <li>
      <strong>Studio</strong> — desktop planning canvas: rink map, timeline, path authoring, music
      alignment, compliance checker, optimizer suggestions, program library
    </li>
    <li>
      <strong>Local files</strong> — your programs stay on your machine (or wherever you save
      them). No accounts, no cloud program library
    </li>
    <li>
      <strong>Coach-to-coach</strong> — export <code>.edges</code>, send it however you already
      share files (email, AirDrop, Drive). They open it in EDGES
    </li>
  </ul>
  <p>
    <strong>Rinkside</strong> (phone boards surface) is a separate glanceable view for at-the-rink
    use; Studio is the main planning desk.
  </p>

  <h3>What EDGES is not</h3>
  <ul>
    <li>Not a club scheduling or rink operations tool</li>
    <li>Not a whole-program generator</li>
    <li>Not an identity or accountability system</li>
  </ul>

  <h3>Next step</h3>
  <ul class="help-links">
    <li>
      <button type="button" class="help-link-btn" onclick={() => onNavigate('send-a-program')}>
        Send a program to another coach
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
