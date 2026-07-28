# Privacy and licensing

## Privacy — what leaves your browser

When you open EDGES, the hosting provider delivers the application (HTML, JavaScript, fonts, bundled
rules data). After that initial load, EDGES does **not** send your programs, skater notes, audio
files, or coaching data to EDGES or to any analytics, telemetry, or error-reporting service. There
are no accounts and no backend that stores your work.

The app may fetch **only same-origin demo fixtures** from the host when you explicitly open the
sample program. Your own programs live on your device — saved through your browser's file APIs,
IndexedDB, or downloads you choose. Music you attach stays local unless you export it inside an
`.edges` package you send to someone else.

Beat detection and compliance scoring run in your browser. No third-party font CDNs or map tiles load
at runtime.

Full technical inventory: [../PRIVACY.md](../PRIVACY.md).

## Who can see your data

| Party | Sees program content? |
|-------|----------------------|
| EDGES / app author | No — by architecture, not policy |
| Netlify (static host) | Only normal web logs for **app asset** requests |
| Another coach | Only if you send them an `.edges` file |

## Governance (personalization)

Some features (optimizer land-rates, personalized suggestions) require a **consent attestation**
per athlete in the program. That attestation is stored **in your local program or profile data** —
not sent to a server. See [../GOVERNANCE.md](../GOVERNANCE.md).

## Licensing

EDGES is open-source software under the **GNU Affero General Public License v3.0 (AGPL-3.0)**.

- **Studio** and the shared engine/document core are AGPL.
- **Rinkside** (boards phone surface) is a separate commercial-tier bundle that imports the AGPL core.

You may use, study, and modify the AGPL portions under AGPL terms. If you run a modified version as
a network service, AGPL requires making corresponding source available to users.

**Commercial licensing:** Separate terms may be available for uses not compatible with AGPL,
including commercial Rinkside deployment. Contact the copyright holder.

- Full license: [../../LICENSE](../../LICENSE)
- Third-party fonts and dependencies: [../../THIRD_PARTY_NOTICES](../../THIRD_PARTY_NOTICES)
- Dependency audit: [../DEPENDENCY_LICENSE_INVENTORY.md](../DEPENDENCY_LICENSE_INVENTORY.md)

## Related

- [What is EDGES?](WHAT_IS_EDGES.md)
- [Send a program](SEND_A_PROGRAM.md)
- Hosting model: [../HOSTING.md](../HOSTING.md)
