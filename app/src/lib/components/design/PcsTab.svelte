<script lang="ts">
  import { athleteProfile, setAthleteProfile } from '../../store'
  import type { AthleteProfile, PcsBaseline } from '../../types-athlete'

  interface Props {
    compact?: boolean
  }

  let { compact = false }: Props = $props()

  let profile = $state<AthleteProfile | null>(null)

  athleteProfile.subscribe((v) => {
    profile = v
  })

  const pcs = $derived(profile?.pcsBaseline ?? {})

  function updateField(field: keyof PcsBaseline, raw: string) {
    if (!profile) return
    const value = Number.parseFloat(raw.replace(',', '.'))
    if (Number.isNaN(value)) return
    const pcsBaseline: PcsBaseline = { ...profile.pcsBaseline, [field]: value }
    setAthleteProfile({ ...profile, pcsBaseline })
  }

  function fmt(n: number | undefined): string {
    if (n == null) return '0,00'
    return n.toFixed(2).replace('.', ',')
  }
</script>

<div class="pcs" class:compact>
  {#if profile}
    {#if !compact}
      <h3>Program component score</h3>
    {/if}
    <div class="grid">
      <label class="field">
        <span>Factor</span>
        <input
          class="data"
          type="text"
          inputmode="decimal"
          value={fmt(pcs.segmentFactor ?? 1.67)}
          onchange={(e) => updateField('segmentFactor', (e.target as HTMLInputElement).value)}
        />
      </label>
      <label class="field">
        <span>Composition</span>
        <input
          class="data"
          type="text"
          inputmode="decimal"
          value={fmt(pcs.composition)}
          onchange={(e) => updateField('composition', (e.target as HTMLInputElement).value)}
        />
      </label>
      <label class="field">
        <span>Presentation</span>
        <input
          class="data"
          type="text"
          inputmode="decimal"
          value={fmt(pcs.presentation)}
          onchange={(e) => updateField('presentation', (e.target as HTMLInputElement).value)}
        />
      </label>
      <label class="field">
        <span>Skating skills</span>
        <input
          class="data"
          type="text"
          inputmode="decimal"
          value={fmt(pcs.skatingSkills)}
          onchange={(e) => updateField('skatingSkills', (e.target as HTMLInputElement).value)}
        />
      </label>
    </div>
  {:else}
    <p class="empty">Load an athlete profile to edit PCS baseline.</p>
  {/if}
</div>

<style>
  .pcs {
    padding: 10px 12px 14px;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .pcs.compact {
    padding: 8px 12px;
  }
  h3 {
    font-size: 12px;
    font-weight: 500;
    color: var(--ink);
    margin: 0 0 10px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
  }
  .field input {
    padding: 5px 7px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 3px;
    font-size: 11px;
    width: 100%;
  }
  .empty {
    font-size: 11px;
    color: var(--edge);
    margin: 0;
  }
</style>
