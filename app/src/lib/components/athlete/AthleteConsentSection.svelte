<script lang="ts">
  import {
    consentAttestation,
    CONSENT_UNLOCK_HINT,
    grantConsent,
    hasPersonalizationConsent,
    revokeConsent,
  } from '../../governance/consent'
  import { athleteProfile, setAthleteProfile } from '../../store'
  import type { AthleteProfile } from '../../types-athlete'
  import CollapsibleSection from '../studio/CollapsibleSection.svelte'

  let profile = $state<AthleteProfile | null>(null)
  let consentChecked = $state(false)

  athleteProfile.subscribe((v) => {
    profile = v
  })

  const consentGranted = $derived(hasPersonalizationConsent(profile))
  const attestation = $derived(consentAttestation(profile))
  const consentBadge = $derived(consentGranted ? 'Granted' : 'Required')
  const consentBadgeTone = $derived(consentGranted ? 'ok' : 'warn')

  function onGrantConsent() {
    if (!profile || !consentChecked) return
    setAthleteProfile(grantConsent(profile))
    consentChecked = false
  }

  function onRevokeConsent() {
    if (!profile) return
    setAthleteProfile(revokeConsent(profile))
  }
</script>

{#if profile}
  <CollapsibleSection
    title="Personalization consent"
    badge={consentBadge}
    badgeTone={consentBadgeTone}
    expanded={!consentGranted}
  >
    {#if consentGranted && attestation}
      <p class="consent-status granted">Personalization unlocked for {profile.label}</p>
      <p class="consent-log">{attestation.statement}</p>
      <p class="consent-log data">
        Attested {new Date(attestation.timestampUtc).toLocaleString()} · {attestation.attestedBy}
      </p>
      <button type="button" class="btn-error-outline consent-revoke" onclick={onRevokeConsent}>
        Revoke consent
      </button>
    {:else}
      <p class="consent-status">
        Program construction, design, and PCS work without consent. To unlock identity, repertoire,
        land-rates, and optimizer: {CONSENT_UNLOCK_HINT}
      </p>
      <label class="consent-toggle">
        <span class="switch">
          <input type="checkbox" bind:checked={consentChecked} />
          <span class="switch-track"></span>
        </span>
        <span class="consent-toggle-label">
          I confirm documented consent to use {profile.label}'s data for personalization
        </span>
      </label>
      <button
        type="button"
        class="consent-grant btn-affirm"
        disabled={!consentChecked}
        onclick={onGrantConsent}
      >
        Log consent attestation
      </button>
    {/if}
  </CollapsibleSection>
{/if}

<style>
  .consent-status {
    margin: 0;
    font-size: var(--type-sm);
    color: var(--edge);
    line-height: 1.4;
  }
  .consent-status.granted {
    color: var(--status-success-text);
    font-weight: 500;
  }
  .consent-log {
    margin: 4px 0 0;
    font-size: var(--type-caption);
    color: var(--ink);
    line-height: 1.35;
  }
  .consent-revoke {
    margin-top: 12px;
    align-self: flex-start;
    min-height: var(--control-height-button);
    padding: var(--control-padding-y) 10px;
    font-size: var(--type-sm);
    cursor: pointer;
  }
  .consent-grant {
    margin-top: 10px;
    align-self: flex-start;
    padding: 5px 10px;
    font-size: var(--type-sm);
    border-radius: var(--control-radius);
    cursor: pointer;
  }
  .consent-grant:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .consent-toggle {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
    cursor: pointer;
  }
  .consent-toggle-label {
    font-size: var(--type-sm);
    color: var(--ink);
    line-height: 1.35;
    flex: 1;
  }
</style>
