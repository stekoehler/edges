<script lang="ts">
  interface Props {
    requireFlyIn: boolean
    requireChangeFoot: boolean
    blockFlyIn: boolean
    blockChangeFoot: boolean
    blockCombo: boolean
    noFlyInOnChangeFoot: boolean
    noChangeFootOnFlyIn: boolean
    ontogglerequiref?: () => void
    ontogglerequirec?: () => void
    ontoggleblockf?: () => void
    ontoggleblockc?: () => void
    ontoggleblockcombo?: () => void
    ontogglenofo?: () => void
    ontogglenocf?: () => void
  }

  let {
    requireFlyIn,
    requireChangeFoot,
    blockFlyIn,
    blockChangeFoot,
    blockCombo,
    noFlyInOnChangeFoot,
    noChangeFootOnFlyIn,
    ontogglerequiref,
    ontogglerequirec,
    ontoggleblockf,
    ontoggleblockc,
    ontoggleblockcombo,
    ontogglenofo,
    ontogglenocf,
  }: Props = $props()

  function pillClass(active: boolean, mode: 'require' | 'block'): string {
    if (!active) return 'feat-btn'
    return mode === 'require' ? 'feat-btn require active' : 'feat-btn block active'
  }
</script>

<div class="spin-features">
  <div class="group">
    <div class="group-label">Mandatory</div>
    <div class="pill-row">
      <button
        type="button"
        class={pillClass(requireFlyIn, 'require')}
        title="Program must include a fly-in spin"
        onclick={() => ontogglerequiref?.()}
      >
        <span class="feat-code">F</span>
        <span class="feat-hint">Fly-in</span>
      </button>
      <button
        type="button"
        class={pillClass(requireChangeFoot, 'require')}
        title="Program must include a change-of-foot spin"
        onclick={() => ontogglerequirec?.()}
      >
        <span class="feat-code">C</span>
        <span class="feat-hint">Change foot</span>
      </button>
    </div>
  </div>

  <div class="group">
    <div class="group-label">Block</div>
    <div class="pill-row">
      <button
        type="button"
        class={pillClass(blockFlyIn, 'block')}
        title="No fly-in spins anywhere in the program"
        onclick={() => ontoggleblockf?.()}
      >
        <span class="feat-code">F</span>
        <span class="feat-hint">Fly-in</span>
      </button>
      <button
        type="button"
        class={pillClass(blockChangeFoot, 'block')}
        title="No change-of-foot spins anywhere in the program"
        onclick={() => ontoggleblockc?.()}
      >
        <span class="feat-code">C</span>
        <span class="feat-hint">Change foot</span>
      </button>
      <button
        type="button"
        class={pillClass(blockCombo, 'block')}
        title="No combination spins (CoSp)"
        onclick={() => ontoggleblockcombo?.()}
      >
        <span class="feat-code">Co</span>
        <span class="feat-hint">Combo</span>
      </button>
    </div>
  </div>

  <div class="group">
    <div class="group-label">Combinations</div>
    <p class="group-lead">
      ISU novice rules often allow fly-in on one spin but forbid it on change-of-foot combos — use these
      instead of blocking F globally.
    </p>
    <div class="combo-toggles">
      <label class="combo-toggle">
        <input
          type="checkbox"
          checked={noFlyInOnChangeFoot}
          onchange={() => ontogglenofo?.()}
        />
        <span>No fly-in on change-of-foot spins</span>
      </label>
      <label class="combo-toggle">
        <input
          type="checkbox"
          checked={noChangeFootOnFlyIn}
          onchange={() => ontogglenocf?.()}
        />
        <span>No change of foot on fly-in spins</span>
      </label>
    </div>
  </div>
</div>

<style>
  .spin-features {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .group {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .group-label {
    font-size: var(--type-micro);
    font-weight: 600;
    color: var(--edge);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .group-lead {
    margin: 0;
    font-size: var(--type-caption);
    color: var(--edge);
    line-height: 1.4;
  }

  .pill-row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .feat-btn {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--control-height-chip);
    padding: 0 var(--space-3);
    border: 1px solid var(--border-frost-medium);
    border-radius: var(--control-radius);
    background: var(--surface-input-light);
    color: var(--edge);
    cursor: pointer;
  }

  .feat-btn:hover {
    background: var(--surface-pane-faint);
    border-color: var(--border-frost);
  }

  .feat-btn.require.active {
    background: var(--surface-success-medium);
    border-color: var(--border-success);
    color: var(--status-success-text);
  }

  .feat-btn.block.active {
    background: var(--surface-warn);
    border-color: var(--warn);
    color: var(--ink);
  }

  .feat-code {
    font-weight: 700;
    font-size: var(--type-body);
  }

  .feat-hint {
    font-size: var(--type-caption);
  }

  .combo-toggles {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .combo-toggle {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    font-size: var(--type-caption);
    color: var(--ink);
    cursor: pointer;
  }

  .combo-toggle input {
    margin-top: 2px;
  }
</style>
