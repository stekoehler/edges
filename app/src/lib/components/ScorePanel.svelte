<script lang="ts">
  import { checkCompliance, isCompliant } from '../engine/compliance'
  import { elementValue } from '../engine/score'
  import type { ProgramDocument } from '../types'

  interface Props {
    doc: ProgramDocument
  }

  let { doc }: Props = $props()

  const profileId = $derived(doc.ruleset?.id ?? '—')

  const scored = $derived(
    doc.events
      .filter((e) => e.kind === 'element' && e.element)
      .map((e) => ({
        id: e.id,
        code: e.element!.code,
        cached: e.element!.plannedBaseValue ?? 0,
        engine: elementValue(e.element!.code, doc),
      })),
  )

  const totalCached = $derived(scored.reduce((s, r) => s + r.cached, 0))
  const totalEngine = $derived(scored.reduce((s, r) => s + (r.engine ?? 0), 0))
  const findings = $derived(checkCompliance(doc))
  const compliant = $derived(isCompliant(findings))
</script>

<div class="score">
  <div class="seclabel">
    <span>PROTOCOL · <span class="mono">{profileId}</span></span>
    <span class="{compliant ? 'ok' : 'bad'}">{compliant ? 'COMPLIANT' : 'ISSUES'}</span>
  </div>
  <table>
    <thead>
      <tr>
        <th>Code</th>
        <th>Plan</th>
        <th>Engine</th>
      </tr>
    </thead>
    <tbody>
      {#each scored as row (row.id)}
        <tr>
          <td class="mono">{row.code}</td>
          <td class="mono">{row.cached.toFixed(2)}</td>
          <td class="mono">{(row.engine ?? 0).toFixed(2)}</td>
        </tr>
      {/each}
      <tr class="total">
        <td>TOTAL TES</td>
        <td class="mono">{totalCached.toFixed(2)}</td>
        <td class="mono">{totalEngine.toFixed(2)}</td>
      </tr>
    </tbody>
  </table>
  <div class="findings">
    {#each findings as f, i (i)}
      <div class="finding {f.status.toLowerCase()}">{f.message}</div>
    {/each}
  </div>
</div>

<style>
  .score {
    flex: 1;
    overflow: auto;
    border-bottom: 1px solid var(--frost);
  }
  .seclabel {
    display: flex;
    justify-content: space-between;
    padding: 7px 14px;
    font-size: 10px;
    letter-spacing: 1.5px;
    color: var(--edge);
    border-bottom: 1px solid var(--frost);
  }
  .ok {
    color: var(--success);
  }
  .bad {
    color: var(--fail);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11px;
  }
  th {
    text-align: left;
    font-weight: 400;
    color: var(--edge);
    font-size: 9px;
    letter-spacing: 1px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--frost);
  }
  td {
    padding: 6px 10px;
    border-bottom: 0.5px solid var(--frost);
  }
  tr.total td {
    font-weight: 600;
    border-top: 1px solid var(--frost);
  }
  .findings {
    padding: 10px 12px 14px;
    font-size: 10px;
    color: var(--edge);
  }
  .finding.pass::before {
    content: '✓ ';
    color: var(--success);
  }
  .finding.fail::before {
    content: '✗ ';
    color: var(--fail);
  }
</style>
