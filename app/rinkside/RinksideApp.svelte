<script lang="ts">
  import { onMount } from 'svelte'
  import { CoachSettingsFileError } from '../src/lib/preferences/coachSettings'
  import { musicNotice } from '../src/lib/document/domains/musicStore'
  import { packageNotice } from '../src/lib/package/packageNotice'
  import {
    hasImportedCoachAppearance,
    importCoachAppearanceFile,
  } from '../src/rinkside/loadCoachAppearance'
  import { loadEdgesFile, loadSampleProgram } from '../src/rinkside/loadDevProgram'
  import {
    validateAppearanceFile,
    validateProgramFile,
  } from '../src/rinkside/rinksideFilePick'
  import {
    createRinksideProjection,
    type RinksideProjectionSnapshot,
  } from '../src/rinkside/projection'
  import {
    initRinksideSessionPersistence,
    restoreRinksideSessionOnBoot,
  } from '../src/rinkside/rinksideSession'
  import RinksideShell from '../src/rinkside/RinksideShell.svelte'

  let snapshot = $state<RinksideProjectionSnapshot | null>(null)
  let loadBusy = $state(false)
  let loadError = $state<string | null>(null)
  let showAppearanceBanner = $state(false)
  let packageWarn = $state<string | null>(null)
  let musicWarn = $state<string | null>(null)
  const loadNotice = $derived([packageWarn, musicWarn].filter(Boolean).join(' · ') || null)

  const projection = createRinksideProjection()

  onMount(() => {
    const stopPersistence = initRinksideSessionPersistence()
    // projection re-emits on every playhead tick during playback, not just on document load —
    // only raise the banner on a genuine doc transition, or dismissing it mid-playback would
    // get silently undone by the very next tick.
    let bannerShownForDocId: string | null = null
    const unsub = projection.subscribe((value) => {
      snapshot = value
      const docId = value.doc?.documentId ?? null
      if (docId && docId !== bannerShownForDocId) {
        bannerShownForDocId = docId
        if (!hasImportedCoachAppearance()) {
          showAppearanceBanner = true
        }
      }
    })

    void restoreRinksideSessionOnBoot().catch(() => {
      /* no recovery snapshot — welcome screen */
    })

    // Same load-time warnings Studio surfaces (schema/version drift, music not bundled) —
    // both stores are populated by registerPackageLoadEffect on every setPackage, regardless
    // of which surface loaded the file, but nothing in Rinkside was ever reading them.
    const unsubPackageNotice = packageNotice.subscribe((v) => {
      packageWarn = v
    })
    const unsubMusicNotice = musicNotice.subscribe((v) => {
      musicWarn = v
    })

    return () => {
      unsub()
      stopPersistence()
      unsubPackageNotice()
      unsubMusicNotice()
    }
  })

  async function onOpenSample() {
    loadBusy = true
    loadError = null
    try {
      await loadSampleProgram()
    } catch (err) {
      loadError = err instanceof Error ? err.message : 'Failed to load sample program'
    } finally {
      loadBusy = false
    }
  }

  async function onFileSelected(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const validationError = validateProgramFile(file)
    if (validationError) {
      loadError = validationError
      return
    }
    loadBusy = true
    loadError = null
    try {
      await loadEdgesFile(file)
    } catch (err) {
      loadError = err instanceof Error ? err.message : 'Failed to open file'
    } finally {
      loadBusy = false
    }
  }

  async function onAppearanceFileSelected(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const validationError = validateAppearanceFile(file)
    if (validationError) {
      loadError = validationError
      return
    }
    loadBusy = true
    loadError = null
    try {
      await importCoachAppearanceFile(file)
      showAppearanceBanner = false
    } catch (err) {
      loadError =
        err instanceof CoachSettingsFileError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Failed to import appearance'
    } finally {
      loadBusy = false
    }
  }
</script>

{#if snapshot}
  <RinksideShell
    {snapshot}
    {loadBusy}
    {loadError}
    {loadNotice}
    {showAppearanceBanner}
    onOpenSample={onOpenSample}
    onDismissAppearanceBanner={() => (showAppearanceBanner = false)}
    onFileSelected={onFileSelected}
    onAppearanceFileSelected={onAppearanceFileSelected}
  />
{:else}
  <div class="rinkside-device-shell">
    <div class="rinkside-app" aria-busy="true">
      <p class="boot-hint">Starting Rinkside…</p>
    </div>
  </div>
{/if}

<style>
  .boot-hint {
    margin: auto;
    padding: var(--space-4);
    color: var(--edge);
    font-size: var(--type-md);
    text-align: center;
  }
</style>
