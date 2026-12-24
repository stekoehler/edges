<script lang="ts">
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'
  import { portal } from '../../studio/portalAction'
  import { pdfBytesToLines } from '../../import/scoresheetPdfText'
  import {
    classifyOutcome,
    isSameSkater,
    parseGermanPrintedDate,
    parseScoresheets,
    scoresheetFingerprint,
    type ParsedScoresheet,
  } from '../../import/scoresheetParser'
  import { applyScoresheetImport } from '../../store'
  import type { RosterMergeResult } from '../../import/scoresheetRosterMerge'
  import {
    deuProgressionLevels,
    detectDeuLevelFromSegment,
    suggestDeuLevelReview,
  } from '../../studio/levelAdvancement'
  import type { AthleteProfile } from '../../types-athlete'

  interface Props {
    open: boolean
    profile: AthleteProfile | null
    identityEditable: boolean
    onClose: () => void
    onPatchProfile: (partial: Partial<AthleteProfile>) => void
    /** Fires after a successful apply — parent may want to jump to the Rates roster view. */
    onApplied?: () => void
  }

  let { open, profile, identityEditable, onClose, onPatchProfile, onApplied }: Props = $props()

  /** One skater's sheet; a PDF of a whole group gives one per skater. */
  interface FileParse {
    fileName: string
    sheet?: ParsedScoresheet
    error?: string
    /** Counted in an earlier import. */
    alreadyCounted?: boolean
    included: boolean
  }

  let parses = $state<FileParse[]>([])
  let parsing = $state(false)
  let applyResult = $state<RosterMergeResult | null>(null)
  let applyBlocked = $state(false)
  let applyIdentity = $state(true)
  let selectedLevelId = $state<string | null>(null)
  let dialogEl = $state<HTMLDivElement | undefined>()
  let fileInput = $state<HTMLInputElement | undefined>()

  $effect(() => {
    if (!open || !dialogEl) return
    const id = requestAnimationFrame(() => focusFirstIn(dialogEl!))
    return () => cancelAnimationFrame(id)
  })

  function reset() {
    parses = []
    applyResult = null
    applyBlocked = false
    applyIdentity = true
    selectedLevelId = null
    if (fileInput) fileInput.value = ''
  }

  function closeAndReset() {
    reset()
    onClose()
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      closeAndReset()
    }
  }

  function triggerFilePicker() {
    fileInput?.click()
  }

  async function onFilesPicked(e: Event) {
    const input = e.target as HTMLInputElement
    const files = input.files ? [...input.files] : []
    if (files.length === 0) return
    parsing = true
    applyResult = null
    applyBlocked = false
    const next: FileParse[] = []
    const counted = new Set(profile?.provenance?.importedScoresheets ?? [])
    for (const file of files) {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer())
        const lines = await pdfBytesToLines(bytes)
        for (const sheet of parseScoresheets(lines)) {
          const alreadyCounted = counted.has(scoresheetFingerprint(sheet))
          next.push({ fileName: file.name, sheet, alreadyCounted, included: false })
        }
      } catch (err) {
        next.push({ fileName: file.name, error: err instanceof Error ? err.message : String(err), included: false })
      }
    }
    // Only pre-select what clearly belongs to this athlete: the matching name, or the only skater.
    const names = next.flatMap((p) => (p.sheet?.elements.length ? [p.sheet.skaterName] : []))
    const oneSkater = names.every((name) => name === names[0] || isSameSkater(name, names[0]))
    for (const p of next) {
      if (!p.sheet?.elements.length || p.alreadyCounted) continue
      p.included = oneSkater || isSameSkater(p.sheet.skaterName, profile?.label ?? '')
    }
    parses = next
    parsing = false
  }

  const validSheets = $derived(
    parses.filter((p): p is FileParse & { sheet: ParsedScoresheet } => p.sheet != null && p.included),
  )
  const mixedSkaters = $derived(
    validSheets.some((p) => p.sheet.skaterName !== validSheets[0].sheet.skaterName &&
      !isSameSkater(p.sheet.skaterName, validSheets[0].sheet.skaterName)),
  )
  const canApply = $derived(validSheets.length > 0 && !parsing)

  /** The most recently printed sheet — the best signal for where the skater stands now. */
  const mostRecentSheet = $derived.by((): ParsedScoresheet | null => {
    if (validSheets.length === 0) return null
    return [...validSheets]
      .map((p) => p.sheet)
      .sort((a, b) => {
        const da = parseGermanPrintedDate(a.printedAt) ?? ''
        const db = parseGermanPrintedDate(b.printedAt) ?? ''
        return db.localeCompare(da)
      })[0]
  })

  const detectedName = $derived(mostRecentSheet?.skaterName?.trim() || null)
  const nameAlreadyCurrent = $derived(
    Boolean(detectedName && profile?.label && profile.label.trim() === detectedName),
  )

  const detectedLevelId = $derived(
    mostRecentSheet ? detectDeuLevelFromSegment(mostRecentSheet.segment) : null,
  )
  const detectedDateIso = $derived(mostRecentSheet ? parseGermanPrintedDate(mostRecentSheet.printedAt) : null)
  const levelSuggestion = $derived.by(() => {
    if (!detectedLevelId || !detectedDateIso) return null
    return suggestDeuLevelReview(detectedLevelId, detectedDateIso)
  })

  const levelOptions = deuProgressionLevels()

  $effect(() => {
    if (!detectedLevelId) return
    selectedLevelId = levelSuggestion?.suggestedLevelId ?? detectedLevelId
  })

  const showIdentitySection = $derived(Boolean(mostRecentSheet && (detectedName || detectedLevelId)))

  function apply() {
    if (!canApply) return
    applyResult = applyScoresheetImport(validSheets.map((p) => p.sheet))
    applyBlocked = applyResult === null
    if (applyBlocked) return
    if (identityEditable && applyIdentity) {
      const patch: Partial<AthleteProfile> = {}
      if (detectedName && !nameAlreadyCurrent) patch.label = detectedName
      if (selectedLevelId) {
        patch.jurisdiction = 'deu'
        patch.domesticLevel = selectedLevelId
      }
      if (Object.keys(patch).length > 0) onPatchProfile(patch)
    }
    onApplied?.()
  }
</script>

{#if open}
  <div class="import-stage" use:portal>
    <div class="scrim" onclick={closeAndReset} aria-hidden="true"></div>
    <div
      bind:this={dialogEl}
      class="dialog overlay-shell material-shell-overlay"
      data-surface="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scoresheet-import-title"
      tabindex="-1"
      use:focusTrap
      onkeydown={onKeydown}
    >
      <h3 id="scoresheet-import-title" class="title">Import scoresheets</h3>
      <p class="hint">
        Pick one or more protocol PDFs ("Judges Details per Skater"). Review the parsed elements
        below, then apply to add them to this athlete's known-elements roster.
      </p>

      <input
        bind:this={fileInput}
        class="sr-only"
        type="file"
        accept=".pdf,application/pdf"
        multiple
        onchange={onFilesPicked}
      />
      <button type="button" class="btn-secondary file-picker-btn" onclick={triggerFilePicker}>
        Choose PDFs…
      </button>
      {#if parses.length > 0}
        <span class="file-count">{parses.filter((p) => p.sheet).length} skater{parses.filter((p) => p.sheet).length === 1 ? '' : 's'} found</span>
      {/if}

      {#if parsing}
        <p class="status">Parsing…</p>
      {/if}

      {#if showIdentitySection && !applyResult}
        <div class="identity-card">
          <label class="identity-toggle">
            <input type="checkbox" bind:checked={applyIdentity} disabled={!identityEditable} />
            <span>Also update athlete details from the most recent sheet</span>
          </label>
          {#if !identityEditable}
            <p class="identity-locked-hint">
              Locked until personalization consent is granted above.
            </p>
          {:else if applyIdentity}
            <div class="identity-fields">
              {#if detectedName}
                <div class="identity-row">
                  <span class="identity-label">Name</span>
                  <span class="identity-value">
                    {detectedName}
                    {#if nameAlreadyCurrent}<span class="identity-note">(already matches)</span>{/if}
                  </span>
                </div>
              {/if}
              {#if detectedLevelId}
                <div class="identity-row">
                  <span class="identity-label">Level</span>
                  <select bind:value={selectedLevelId} class="ui-select">
                    {#each levelOptions as level (level.id)}
                      <option value={level.id}>{level.label}</option>
                    {/each}
                  </select>
                </div>
                {#if levelSuggestion?.note}
                  <p class="level-note">{levelSuggestion.note}</p>
                {/if}
              {/if}
            </div>
          {/if}
        </div>
      {/if}

      {#if parses.length > 0 && !parsing}
        <div class="sheets">
          {#if validSheets.length === 0 && parses.some((p) => p.sheet?.elements.length)}
            <p class="hint">
              {parses.some((p) => p.sheet?.elements.length && !p.alreadyCounted)
                ? 'These sheets cover more than one skater. Tick the ones that belong to this athlete.'
                : 'These sheets are already counted in this athlete’s roster.'}
            </p>
          {:else if mixedSkaters}
            <p class="error" role="alert">
              The ticked sheets carry different names. Check that they all belong to this athlete.
            </p>
          {/if}
          {#each parses as p, i (i)}
            <div class="sheet-card">
              <div class="sheet-head">
                {#if p.sheet?.elements.length}
                  <label class="sheet-pick">
                    <input type="checkbox" bind:checked={p.included} disabled={applyResult !== null} />
                    <strong>{p.sheet.skaterName || p.fileName}</strong>
                  </label>
                  {#if p.sheet.skaterName}<span class="sheet-meta">{p.fileName}</span>{/if}
                {:else}
                  <strong>{p.fileName}</strong>
                {/if}
                {#if p.alreadyCounted}
                  <span class="sheet-meta">Already counted. Ticking it counts it a second time.</span>
                {/if}
                {#if p.sheet}
                  <span class="sheet-meta">
                    {p.sheet.competition ?? 'Unknown competition'} · {p.sheet.segment ?? ''} ·
                    rank {p.sheet.rank || '—'} · TSS {p.sheet.tss}
                  </span>
                {/if}
              </div>
              {#if p.error}
                <p class="error">Could not read this file: {p.error}</p>
              {:else if p.sheet}
                {#if p.sheet.elements.length === 0}
                  <p class="error">No elements recognized — this may not be the expected sheet format.</p>
                {:else}
                  <table class="elements">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>GOE</th>
                        <th>Outcome</th>
                        <th>Final</th>
                      </tr>
                    </thead>
                    <tbody>
                      {#each p.sheet.elements as el (el.index)}
                        <tr>
                          <td>{el.code}{el.infoFlag ? ` [${el.infoFlag}]` : ''}</td>
                          <td>{el.goe > 0 ? '+' : ''}{el.goe.toFixed(2)}</td>
                          <td>{classifyOutcome(el)}</td>
                          <td>{el.finalValue.toFixed(2)}</td>
                        </tr>
                      {/each}
                    </tbody>
                  </table>
                {/if}
                {#if p.sheet.warnings.length > 0}
                  <ul class="warnings">
                    {#each p.sheet.warnings as w}
                      <li>{w}</li>
                    {/each}
                  </ul>
                {/if}
              {/if}
            </div>
          {/each}
        </div>
      {/if}

      {#if applyBlocked}
        <p class="error" role="alert">
          Nothing was imported: this athlete has no personalization consent on file. Grant it at the
          top of the Athlete tab, then import again.
        </p>
      {/if}

      {#if applyResult}
        <div class="apply-result" role="status">
          <p class="apply-result-headline">
            ✓ Roster updated — {applyResult.updatedCodes.length} element{applyResult.updatedCodes.length === 1 ? '' : 's'}
            changed: <span class="code-list">{applyResult.updatedCodes.join(', ')}</span>.
            Check the Rates view to see the new numbers.
          </p>
          {#if applyResult.skippedManualOverrideCodes.length > 0}
            <p>
              Kept the rates you typed in for {applyResult.skippedManualOverrideCodes.join(', ')}. To let
              imports set one, take it off the roster and add it again.
            </p>
          {/if}
          {#if identityEditable && applyIdentity && (detectedName && !nameAlreadyCurrent || selectedLevelId)}
            <p>
              Athlete details updated{detectedName && !nameAlreadyCurrent ? ` — name set to "${detectedName}"` : ''}{selectedLevelId ? `, level set to ${levelOptions.find((l) => l.id === selectedLevelId)?.label ?? selectedLevelId}` : ''}.
            </p>
          {/if}
          {#if applyResult.warnings.length > 0}
            <ul class="warnings">
              {#each applyResult.warnings as w}
                <li>{w}</li>
              {/each}
            </ul>
          {/if}
        </div>
      {/if}

      <footer class="actions">
        <button type="button" class="btn-secondary confirm-btn" onclick={closeAndReset}>
          {applyResult ? 'Done' : 'Cancel'}
        </button>
        {#if !applyResult}
          <button type="button" class="confirm-btn btn-affirm" disabled={!canApply} onclick={apply}>
            Apply to roster
          </button>
        {/if}
      </footer>
    </div>
  </div>
{/if}

<style>
  .import-stage {
    position: fixed;
    inset: 0;
    z-index: 1400;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .scrim {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.32);
  }
  .dialog {
    position: relative;
    width: min(34rem, 100%);
    max-height: min(80vh, 700px);
    overflow-y: auto;
    padding: 16px 18px 14px;
    border-radius: var(--window-radius, 12px);
    box-shadow: var(--shadow-overlay, 0 12px 40px rgba(0, 0, 0, 0.18));
  }
  .title {
    margin: 0 0 6px;
    font-size: var(--type-md-plus);
    font-weight: 600;
    color: var(--ink);
  }
  .hint {
    margin: 0 0 12px;
    font-size: var(--type-sm);
    line-height: 1.4;
    color: var(--edge);
  }
  .file-picker-btn {
    height: var(--control-height-button);
    padding: var(--control-padding-y) 14px;
    font-size: var(--type-sm);
    cursor: pointer;
  }
  .file-count {
    margin-left: 10px;
    font-size: var(--type-sm);
    color: var(--edge);
  }
  .status {
    font-size: var(--type-sm);
    color: var(--edge);
  }
  .identity-card {
    margin-top: 12px;
    padding: 8px 10px;
    border: 1px solid var(--border-teal-muted);
    background: var(--surface-teal-chip);
    border-radius: var(--control-radius);
  }
  .identity-toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: var(--type-sm);
    color: var(--ink);
    cursor: pointer;
  }
  .identity-locked-hint {
    margin: 6px 0 0;
    font-size: var(--type-caption);
    color: var(--edge);
  }
  .identity-fields {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 8px;
  }
  .identity-row {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: var(--type-sm);
  }
  .identity-label {
    flex: 0 0 48px;
    color: var(--edge);
  }
  .identity-value {
    color: var(--ink);
    font-weight: 500;
  }
  .identity-note {
    font-weight: 400;
    color: var(--edge);
    margin-left: 4px;
  }
  .level-note {
    margin: 2px 0 0 56px;
    font-size: var(--type-caption);
    color: var(--edge);
    line-height: 1.4;
  }
  .sheets {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 12px 0;
  }
  .sheet-card {
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    padding: 8px 10px;
    background: var(--surface-input-soft);
  }
  .sheet-head {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-bottom: 6px;
  }
  .sheet-pick {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
  }
  .sheet-meta {
    font-size: var(--type-caption);
    color: var(--edge);
  }
  .elements {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--type-sm);
  }
  .elements th,
  .elements td {
    text-align: left;
    padding: 2px 6px 2px 0;
  }
  .elements th {
    color: var(--edge);
    font-weight: 500;
  }
  .error {
    color: var(--status-error, #c0392b);
    font-size: var(--type-sm);
    margin: 4px 0;
  }
  .warnings {
    margin: 6px 0 0;
    padding-left: 18px;
    font-size: var(--type-caption);
    color: var(--edge);
  }
  .apply-result {
    margin: 10px 0;
    font-size: var(--type-sm);
    color: var(--ink);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .apply-result-headline {
    font-weight: 500;
  }
  .code-list {
    font-weight: 400;
    color: var(--edge);
  }
  .actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 10px;
  }
  .actions :global(.confirm-btn) {
    align-self: auto;
    min-height: var(--control-height-button);
    padding: var(--control-padding-y) 10px;
    font-size: var(--type-sm);
    cursor: pointer;
  }
</style>
