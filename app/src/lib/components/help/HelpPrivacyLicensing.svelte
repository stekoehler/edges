<script lang="ts">
  import type { HelpTabId } from '../../studio/helpShell'
  import '../help/helpProse.css'

  interface Props {
    onNavigate: (tab: HelpTabId) => void
  }
  let { onNavigate }: Props = $props()
</script>

<div class="help-prose">
  <h3>Privacy — what leaves your browser</h3>
  <p>
    When you open EDGES, the hosting provider delivers the application (HTML, JavaScript, fonts,
    bundled rules data). After that initial load, EDGES does <strong>not</strong> send your
    programs, skater notes, audio files, or coaching data to EDGES or to any analytics,
    telemetry, or error-reporting service. There are no accounts and no backend that stores your
    work.
  </p>
  <p>
    The app may fetch <strong>only same-origin demo fixtures</strong> from the host when you
    explicitly open the sample program. Your own programs live on your device — saved through
    your browser's file APIs, IndexedDB, or downloads you choose. Music you attach stays local
    unless you export it inside an <code>.edges</code> package you send to someone else.
  </p>
  <p>Beat detection and compliance scoring run in your browser. No third-party font CDNs or map tiles load at runtime.</p>

  <h3>Who can see your data</h3>
  <table>
    <thead>
      <tr><th>Party</th><th>Sees program content?</th></tr>
    </thead>
    <tbody>
      <tr><td>EDGES / app author</td><td>No — by architecture, not policy</td></tr>
      <tr><td>Hosting provider</td><td>Only normal web logs for app asset requests</td></tr>
      <tr><td>Another coach</td><td>Only if you send them an <code>.edges</code> file</td></tr>
    </tbody>
  </table>

  <h3>Governance (personalization)</h3>
  <p>
    Some features (optimizer land-rates, personalized suggestions) require a
    <strong>consent attestation</strong> per athlete in the program. That attestation is stored in
    your local program or profile data — not sent to a server.
  </p>

  <h3>Licensing</h3>
  <p>
    EDGES is open-source software under the <strong>GNU Affero General Public License v3.0
    (AGPL-3.0)</strong>.
  </p>
  <ul>
    <li><strong>Studio</strong> and the shared engine/document core are AGPL.</li>
    <li><strong>Rinkside</strong> (boards phone surface) is a separate commercial-tier bundle that imports the AGPL core.</li>
  </ul>
  <p>
    You may use, study, and modify the AGPL portions under AGPL terms. If you run a modified
    version as a network service, AGPL requires making corresponding source available to users.
  </p>
  <p class="help-note">
    <strong>Commercial licensing:</strong> separate terms may be available for uses not
    compatible with AGPL, including commercial Rinkside deployment. Contact
    <a href="mailto:hello.edges.studio@gmail.com">hello.edges.studio@gmail.com</a>.
  </p>

  <h3>Legal notices</h3>
  <p>
    EDGES is operated from Germany, so it carries the notices German law requires. Both open in a
    new tab — your open program stays exactly where it is.
  </p>
  <ul class="help-links">
    <li><a href="/impressum/" target="_blank" rel="noopener">Impressum</a></li>
    <li><a href="/datenschutz/" target="_blank" rel="noopener">Datenschutzerklärung</a></li>
  </ul>

  <h3>Related</h3>
  <ul class="help-links">
    <li>
      <button type="button" class="help-link-btn" onclick={() => onNavigate('what-is-edges')}>
        What is EDGES?
      </button>
    </li>
    <li>
      <button type="button" class="help-link-btn" onclick={() => onNavigate('send-a-program')}>
        Send a program
      </button>
    </li>
  </ul>
</div>
