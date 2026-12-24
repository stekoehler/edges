<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { get } from 'svelte/store'
  import AthletePane from './lib/components/AthletePane.svelte'
  import BuilderPane from './lib/components/BuilderPane.svelte'
  import ProtocolPanel from './lib/components/ProtocolPanel.svelte'
  import InfiniteCanvas from './lib/components/studio/InfiniteCanvas.svelte'
  import RinkStage from './lib/components/studio/RinkStage.svelte'
  import RinkContextMenu from './lib/components/studio/RinkContextMenu.svelte'
  import ChapterContextMenu from './lib/components/studio/ChapterContextMenu.svelte'
  import ChapterCreateDialog from './lib/components/studio/ChapterCreateDialog.svelte'
  import NoteCreateDialog from './lib/components/studio/NoteCreateDialog.svelte'
  import AnnotationContextMenu from './lib/components/studio/AnnotationContextMenu.svelte'
  import RosterSuccessRateMenu from './lib/components/athlete/RosterSuccessRateMenu.svelte'
  import TrackTimeline from './lib/components/studio/TrackTimeline.svelte'
  import FloatingPane from './lib/components/studio/FloatingPane.svelte'
  import FloatingPaneRail from './lib/components/studio/FloatingPaneRail.svelte'
  import DockStudioShell from './lib/components/studio/DockStudioShell.svelte'
  import StudioTopBar from './lib/components/studio/StudioTopBar.svelte'
  import ProgramSegmentControl from './lib/components/studio/ProgramSegmentControl.svelte'
  import PaneLayoutSegmentControl from './lib/components/studio/PaneLayoutSegmentControl.svelte'
  import SkaterPinToggle from './lib/components/studio/SkaterPinToggle.svelte'
  import TimelineTransportBar from './lib/components/studio/TimelineTransportBar.svelte'
  import TimelineRippleToggle from './lib/components/studio/TimelineRippleToggle.svelte'
  import FileSaveConsentDialog from './lib/components/studio/FileSaveConsentDialog.svelte'
  import ReceiveBanner from './lib/components/studio/ReceiveBanner.svelte'
  import DuplicateProgramDialog from './lib/components/studio/DuplicateProgramDialog.svelte'
  import { keepProgram, type ExistingProgram } from './lib/document/library/keepProgram'
  import { installProgramDropTarget } from './lib/receive/programDrop'
  import NewProgramDialog from './lib/components/studio/NewProgramDialog.svelte'
  import LibraryScreen from './lib/components/studio/LibraryScreen.svelte'
  import SurfaceHandoffOverlay from './lib/components/studio/SurfaceHandoffOverlay.svelte'
  import MusicBeatPanel from './lib/components/studio/MusicBeatPanel.svelte'
  import SettingsShell from './lib/components/studio/SettingsShell.svelte'
  import HelpShell from './lib/components/studio/HelpShell.svelte'
  import VersionHistoryPanel from './lib/components/studio/VersionHistoryPanel.svelte'
  import ConfirmDialog from './lib/components/studio/ConfirmDialog.svelte'
  import {
    dismissLibraryDemo,
    LIBRARY_DEMO_DOCUMENT_ID,
    markLibraryIntroSeen,
  } from './lib/document/library/libraryDemo'
  import { documentStorage } from './lib/document/storage/browser'
  import {
    fileWriteConsentIfNeeded,
    grantFileWriteConsent,
    openEdgesFile,
    openEdgesViaNativePicker,
    openIncomingProgram,
    openPendingOsFile,
    openSampleProgram,
    openLibraryProgramRow,
    recordLibraryRecent,
    relocateBoundFile,
    relocatePrompt,
    relocatePromptIfBound,
    restoreFromRecovery,
    returnToLibrary,
    saveBoundFileNow,
    scoredElementCount,
    skipFileWriteConsent,
    suggestedNewProgramFilename,
    type FileWriteConsent,
  } from './lib/document/lifecycle'
  import {
    clearDismissedOpenConsent,
    loadDismissedOpenConsentIds,
    persistDismissedOpenConsent,
    saveOpenProgramToNewFile,
  } from './lib/document/fileAccessConsent'
  import { initTabLock } from './lib/document/storage/tabLock'
  import type { LibraryProgramRef } from './lib/document/library/types'
  import type { DurabilityState } from './lib/document/storage/durability'
  import { loadFileBinding } from './lib/document/storage/fileBindings'
  import { packPolicyFromFile, type PackPolicy } from './lib/document/storage/packPolicy'
  import {
    dismissFsaaNudge,
    FSAA_NUDGE_COPY,
    readFsaaNudgeDismissed,
    shouldShowFsaaNudge,
  } from './lib/document/storage/fsaaNudge'
  import {
    autosaveAt,
    autosaveStatus,
    discardProgramRecovery,
    durabilityAt,
    durabilityHint,
    durabilityStatus,
    formatVersionWhen,
  } from './lib/studio/documentAutosave'
  import {
    clampPane,
    DEFAULT_PANE_STACK,
    focusPaneStack,
    loadPaneLayout,
    paneZIndex,
    savePaneLayout,
    snapGuidesForPane,
    snapGuidesForPaneResize,
    snapPaneRect,
    snapPaneResize,
    type PaneId,
    type PaneLayout,
    type PaneRect,
    type SnapGuide,
  } from './lib/studio/layout'
  import {
    DOCK_MIN_STUDIO_W,
    loadDockLayout,
    saveDockLayout,
    shouldPersistFloatingLayout,
    toggleMinimized,
    type DockLayoutState,
  } from './lib/studio/dockLayout'
  import {
    collapseFloatingPaneToRail,
    clampExpandedPaneX,
    ensureFloatingRailState,
    expandFloatingPaneFromRail,
    floatingExpandedPaneRect,
  } from './lib/studio/floatPaneRail'
  import {
    collapseMotionFrom,
    collapseMotionTarget,
    expandMotionFrom,
    expandMotionTarget,
    floatPaneMotionTiming,
    prefersReducedPaneMotion,
    type FloatPaneMotion,
  } from './lib/studio/floatPaneMotion'
  import { setStudioConfig, studioConfig } from './lib/studio/studioConfig'
  import { syncStudioMaterialShell, studioTheme } from './lib/studio/studioTheme'
  import { installRippleHoldListeners, isTypingTarget, matchesNudgePlayheadBackKey, matchesNudgePlayheadForwardKey, matchesPathDrawKey, matchesPlayPauseKey, matchesTogglePaneLayoutChord, shortcutCaptureActive, spacePanEngaged, togglePaneLayoutFromShortcut } from './lib/studio/keyboardShortcuts'
  import { nudgeSecByBeats } from './lib/music/beatMap'
  import { studioShortcuts } from './lib/preferences/shortcutPrefs'
  import { studioLayoutContext } from './lib/studio/studioLayoutContext'
  import { closeSettings, openSettings, settingsOpen, toggleSettings } from './lib/studio/settingsShell'
  import { openHelp } from './lib/studio/helpShell'
  import {
    librarySurfaceIn,
    librarySurfaceOut,
    runSurfaceHandoff,
    studioSurfaceIn,
    studioSurfaceOut,
    type SurfaceHandoffState,
  } from './lib/studio/surfaceHandoff'
  import { LAYOUT_GEOMETRY_RESET_EVENT } from './lib/studio/layoutReset'
  import {
    audioUrl,
    beginPathDrawSession,
    activeChapter,
    canRedo,
    canUndo,
    cancelPathDrawSession,
    disarmPathDrawSession,
    clearIce,
    clearProgram,
    clearPlacement,
    copyEvent,
    createNewProgram,
    currentTime,
    deleteEvent,
    deselectAll,
    duplicateEvent,
    drawMode,
    isPlaying,
    cancelPendingCategorySync,
    confirmPendingCategorySync,
    ensureAthleteProfile,
    moveEventStart,
    resizeEventTime,
    nextInsertSec,
    pasteEvent,
    pathDrawSession,
    builderPaneRequest,
    clearPlacementAnchor,
    placementAnchorPos,
    placementGhost,
    placementNotice,
    placementPhysicsHint,
    program,
    getLoadedAudioMime,
    loaded,
    redo,
    selectedId,
    selectedAnnotationId,
    setProgramTitle,
    timelineNotice,
    musicNotice,
    packageNotice,
    pendingCategorySync,
    undo,
    updateProgram,
    type PendingCategorySync,
  } from './lib/store'
  import { programAudioBlob } from './lib/music/programAudio'
  import type { LoadedPackage, ProgramDocument } from './lib/types'
  import { physicsHintClass, type PlacementPhysicsHint } from './lib/studio/placementPhysics'
  import { studioStatusAnnouncement } from './lib/studio/statusAnnouncement'

  let doc = $state<ProgramDocument | null>(null)
  let time = $state(0)
  let sel = $state<string | null>(null)
  let audioSrc = $state<string | null>(null)
  let playing = $state(false)
  let drawing = $state(false)
  let pathDrawing = $state(false)
  let pathDrawEditing = $state(false)
  let pathDrawLabel = $state('')
  let placing = $state(false)
  let placeLabel = $state('')
  let audioEl: HTMLAudioElement | undefined = $state()
  let studioEl: HTMLElement | undefined = $state()
  let panes = $state<PaneLayout>(loadPaneLayout(1200, 800))
  let dockState = $state<DockLayoutState>(loadDockLayout())
  let floatPaneMotion = $state<FloatPaneMotion | null>(null)
  let paneLayoutMode = $state<'docked' | 'floating'>('docked')
  let floatPanesManual = $state(false)
  let dockPanesManual = $state(false)
  let prevPaneLayoutMode = $state<'docked' | 'floating'>('docked')
  let studioSize = $state({ w: 0, h: 0 })
  let studioLayoutReady = false
  /** Studio size as of the last resize tick — lets the resize effect compute a delta instead
   * of just an absolute clamp, so edge-anchored panes (see below) can track the edge. */
  let lastStudioSize = { w: 0, h: 0 }
  let paneStack = $state<PaneId[]>([...DEFAULT_PANE_STACK])
  let snapGuides = $state<SnapGuide[]>([])
  let undoOk = $state(false)
  let redoOk = $state(false)
  let chapterView = $state<import('./lib/types').ProgramChapter | null>(null)
  let versionsOpen = $state(false)
  let saveStatus = $state<'idle' | 'saving' | 'saved' | 'error'>('idle')
  let saveAt = $state<number | null>(null)
  let durabilityState = $state<DurabilityState>('idle')
  let durabilityAtMs = $state<number | null>(null)
  let libraryScreen = $state<LibraryScreen | null>(null)
  let libraryVaultName = $state<string | null>(null)
  let libraryScanSkipped = $state(0)
  let libraryScanning = $state(false)
  let libraryLoading = $state(true)
  let tabBlocked = $state(false)
  /** The other tab closed, but this copy may be older than what it saved — reload before editing. */
  let tabFreed = $state(false)
  let fileSaveConsent = $state<FileWriteConsent | null>(null)
  let categorySync = $state<PendingCategorySync | null>(null)
  let fileConsentAuthorizing = $state(false)
  let consentCheckGen = 0
  const dismissedFileConsentIds = loadDismissedOpenConsentIds()
  const dismissedRelocateIds = new Set<string>()
  let shareMessage = $state<string | null>(null)
  let shareError = $state<string | null>(null)
  let placementMsg = $state<string | null>(null)
  let timelineMsg = $state<string | null>(null)
  let insertAt = $state(0)
  let physicsHint = $state<PlacementPhysicsHint | null>(null)
  let editingTitle = $state(false)
  let titleDraft = $state('')
  let titleInput = $state<HTMLInputElement | undefined>()
  let musicBeatOpen = $state(false)
  let bootComplete = $state(false)
  let surfaceHandoff = $state<SurfaceHandoffState | null>(null)
  const libraryActive = $derived(bootComplete && !doc)

  $effect(() => {
    if (!bootComplete) return
    syncStudioMaterialShell(get(studioTheme).prefs)
  })
  let clearProgramOpen = $state(false)
  let clearProgramDiscardRecovery = $state(false)
  let clearProgramSaveToFile = $state(true)
  let clearProgramElementCount = $state(0)
  let newProgramReplaceOpen = $state(false)
  let newProgramSaveOpen = $state(false)
  let newProgramSuggestedName = $state('program.edges')
  /** Blocks late workspace snapshot from clobbering an explicit New/Open during boot. */
  let bootUserAction = $state(false)
  /**
   * The program that arrived from the receive surface and has not been kept yet.
   *
   * Held as an id rather than a boolean so opening anything else clears it for free — no reset
   * scattered through every open path.
   */
  let receivedDocumentId = $state<string | null>(null)
  /** Bytes exactly as received — kept so the Keep action writes the file she was sent (E6). */
  let receivedBytes = $state<Uint8Array | null>(null)
  let receivedFileName = $state('program.edges')
  let receivedPackPolicy = $state<PackPolicy | undefined>(undefined)
  /** Drives the Keep label: "my library" means nothing to a coach who has none yet. */
  let receiveHasLibrary = $state(false)
  let keepBusy = $state(false)
  let duplicateExisting = $state<ExistingProgram | null>(null)
  /** A file is being dragged over the window — drives the "drop it here" affordance. */
  let programDropActive = $state(false)
  let scrubbing = $state(false)
  let spaceArmedForPlay = $state(false)
  let musicWarn = $state<string | null>(null)
  let packageWarn = $state<string | null>(null)
  let hasFileBinding = $state(false)
  let fsaaNudgeDismissed = $state(readFsaaNudgeDismissed())

  /** A received program, still on screen and still unkept. */
  const showReceiveBanner = $derived(
    Boolean(doc) &&
      !libraryActive &&
      receivedBytes != null &&
      receivedDocumentId != null &&
      doc?.documentId === receivedDocumentId,
  )

  const showFsaaNudge = $derived(
    // Suppressed while the Keep action is up. Both live in the same strip of screen and say
    // roughly the same thing; two competing nudges is worse than either alone.
    !showReceiveBanner &&
      shouldShowFsaaNudge({
        fsaaAvailable: documentStorage.fsaaAvailable(),
        hasFileBinding,
        studioActive: !libraryActive && Boolean(doc),
        durabilityState,
        dismissed: fsaaNudgeDismissed,
      }),
  )

  const durabilityHintText = $derived(
    doc
      ? durabilityHint(durabilityState, durabilityAtMs, formatVersionWhen)
      : null,
  )

  const statusAnnouncement = $derived(
    studioStatusAnnouncement({
      placing,
      placeLabel,
      physicsHint,
      pathDrawing,
      pathDrawEditing,
      pathDrawLabel,
      placementMsg,
      timelineMsg,
      shareMessage,
      shareError,
      chapterView,
      doc,
      libraryActive,
      tabBlocked,
      tabFreed,
      fileConsentAuthorizing,
      durabilityState,
      durabilityAtMs,
      durabilityHintText,
      saveStatus,
      saveAt,
      saveAtLabel: saveAt ? formatVersionWhen(saveAt) : null,
      packageWarn,
      showFsaaNudge,
      fsaaNudgeCopy: FSAA_NUDGE_COPY,
      musicWarn,
    }),
  )

  $effect(() => {
    const documentId = doc?.documentId
    if (!documentId) {
      hasFileBinding = false
      return
    }
    let cancelled = false
    void loadFileBinding(documentId).then((binding) => {
      if (!cancelled) hasFileBinding = Boolean(binding)
    })
    return () => {
      cancelled = true
    }
  })

  function onDismissFsaaNudge() {
    dismissFsaaNudge()
    fsaaNudgeDismissed = true
  }

  $effect(() => {
    if (editingTitle && titleInput) {
      titleInput.focus()
      titleInput.select()
    }
  })

  activeChapter.subscribe((v) => {
    chapterView = v
  })

  canUndo.subscribe((v) => {
    undoOk = v
  })
  canRedo.subscribe((v) => {
    redoOk = v
  })

  autosaveStatus.subscribe((v) => {
    saveStatus = v
  })
  autosaveAt.subscribe((v) => {
    saveAt = v
  })
  durabilityStatus.subscribe((v) => {
    durabilityState = v
    const documentId = get(program)?.documentId
    if (
      v !== 'file_missing' ||
      !documentId ||
      fileSaveConsent ||
      fileConsentAuthorizing ||
      dismissedRelocateIds.has(documentId)
    ) {
      return
    }
    void relocatePromptIfBound(documentId).then((consent) => {
      if (
        consent &&
        get(program)?.documentId === documentId &&
        !fileSaveConsent &&
        get(durabilityStatus) === 'file_missing'
      ) {
        fileSaveConsent = consent
      }
    })
  })
  durabilityAt.subscribe((v) => {
    durabilityAtMs = v
  })

  program.subscribe((v) => {
    doc = v
    const documentId = v?.documentId
    const gen = ++consentCheckGen
    if (!documentId || !documentStorage.fsaaAvailable()) return
    if (fileSaveConsent || fileConsentAuthorizing) return
    if (dismissedFileConsentIds.has(documentId)) return
    void fileWriteConsentIfNeeded(documentId).then((consent) => {
      if (gen !== consentCheckGen) return
      if (fileSaveConsent || fileConsentAuthorizing) return
      if (dismissedFileConsentIds.has(documentId)) return
      if (consent && get(program)?.documentId === documentId) {
        fileSaveConsent = consent
      }
    })
  })
  pendingCategorySync.subscribe((v) => {
    categorySync = v
  })
  currentTime.subscribe((v) => {
    time = v
  })
  selectedId.subscribe((v) => {
    sel = v
  })
  audioUrl.subscribe((v) => {
    audioSrc = v
  })
  isPlaying.subscribe((v) => {
    playing = v
  })
  drawMode.subscribe((v) => {
    drawing = v
  })
  pathDrawSession.subscribe((v) => {
    pathDrawing = !!v
    pathDrawEditing = !!v?.editing
    pathDrawLabel = v?.eventLabel ?? ''
  })
  musicNotice.subscribe((v) => {
    musicWarn = v
  })
  packageNotice.subscribe((v) => {
    packageWarn = v
  })
  placementGhost.subscribe((v) => {
    placing = !!v
    if (!v) {
      placeLabel = ''
      return
    }
    if (v.payload) {
      placeLabel = v.payload.code
      return
    }
    const ev = doc?.events.find((e) => e.id === v.existingEventId)
    placeLabel = ev?.element?.code ?? ev?.label ?? 'element'
  })
  placementNotice.subscribe((v) => {
    placementMsg = v
  })
  builderPaneRequest.subscribe((req) => {
    if (req?.focus) {
      focusPane('builder')
      builderPaneRequest.set(null)
    }
  })
  timelineNotice.subscribe((v) => {
    timelineMsg = v
  })
  nextInsertSec.subscribe((v) => {
    insertAt = v
  })
  placementPhysicsHint.subscribe((v) => {
    physicsHint = v
  })

  studioConfig.subscribe((cfg) => {
    if (
      prevPaneLayoutMode === 'docked' &&
      cfg.paneLayoutMode === 'floating' &&
      studioSize.w > 0
    ) {
      panes = applyFloatingMinimized(loadPaneLayout(studioSize.w, studioSize.h), dockState)
    }
    if (
      prevPaneLayoutMode === 'floating' &&
      cfg.paneLayoutMode === 'docked' &&
      studioSize.w > 0 &&
      studioSize.h > 0
    ) {
      dockState = loadDockLayout(studioSize.w, studioSize.h)
    }
    prevPaneLayoutMode = cfg.paneLayoutMode
    paneLayoutMode = cfg.paneLayoutMode
    floatPanesManual = cfg.floatPanesManual
    dockPanesManual = cfg.dockPanesManual
  })

  /** Auto-float on narrow studio width unless user pinned a layout choice. */
  $effect(() => {
    if (!studioLayoutReady || studioSize.w < 1 || floatPanesManual || dockPanesManual) return
    const next = studioSize.w < DOCK_MIN_STUDIO_W ? 'floating' : 'docked'
    if (next !== paneLayoutMode) {
      if (next === 'floating' && studioSize.w > 0) {
        panes = applyFloatingMinimized(loadPaneLayout(studioSize.w, studioSize.h), dockState)
      }
      setStudioConfig({ paneLayoutMode: next })
    }
  })

  $effect(() => {
    if (!studioEl || studioSize.w < 1 || studioSize.h < 1) {
      studioLayoutContext.set(null)
      return
    }
    const rect = studioEl.getBoundingClientRect()
    studioLayoutContext.set({
      paneLayoutMode,
      studioW: studioSize.w,
      studioH: studioSize.h,
      studioLeft: rect.left,
      studioTop: rect.top,
      dockState,
      panes,
    })
  })

  function onDockChange(state: DockLayoutState) {
    dockState = state
    saveDockLayout(state)
  }

  function togglePaneMinimize(id: PaneId) {
    if (paneLayoutMode === 'docked') {
      onDockChange(toggleMinimized(dockState, id))
      return
    }
    if (floatPaneMotion) return
    if (dockState.minimized[id]) {
      beginFloatPaneExpand(id)
      return
    }
    beginFloatPaneCollapse(id)
  }

  function commitFloatPaneCollapse(id: PaneId) {
    const result = collapseFloatingPaneToRail(panes, dockState, id)
    dockState = result.state
    panes = result.panes
    floatPaneMotion = null
    saveDockLayout(result.state)
    if (shouldPersistFloatingLayout(paneLayoutMode)) savePaneLayout(panes)
  }

  function commitFloatPaneExpand(id: PaneId) {
    const result = expandFloatingPaneFromRail(panes, dockState, id)
    dockState = result.state
    panes = result.panes
    floatPaneMotion = null
    saveDockLayout(result.state)
    if (shouldPersistFloatingLayout(paneLayoutMode)) savePaneLayout(panes)
  }

  function beginFloatPaneCollapse(id: PaneId) {
    if (prefersReducedPaneMotion()) {
      commitFloatPaneCollapse(id)
      return
    }
    const from = collapseMotionFrom(panes, dockState, id, paneLayoutMode)
    const to = collapseMotionTarget(dockState, id)
    const timing = floatPaneMotionTiming(from, to)
    floatPaneMotion = {
      id,
      phase: 'collapsing',
      to,
      ...timing,
    }
  }

  function beginFloatPaneExpand(id: PaneId) {
    const saved = dockState.floatRects?.[id]
    if (!saved) {
      commitFloatPaneExpand(id)
      return
    }
    if (prefersReducedPaneMotion()) {
      commitFloatPaneExpand(id)
      return
    }
    const from = expandMotionFrom(dockState, id)
    const to = expandMotionTarget(dockState, id, saved, paneLayoutMode)
    const timing = floatPaneMotionTiming(from, to)
    floatPaneMotion = {
      id,
      phase: 'expanding',
      to,
      ...timing,
    }
  }

  function onFloatPaneAnimEnd(id: PaneId) {
    if (floatPaneMotion?.id !== id) return
    if (floatPaneMotion.phase === 'collapsing') commitFloatPaneCollapse(id)
    else commitFloatPaneExpand(id)
  }

  function showFloatingPane(id: PaneId): boolean {
    if (floatPaneMotion?.id === id) return true
    return !dockState.minimized[id]
  }

  function floatPaneAnim(id: PaneId): {
    phase: FloatPaneMotion['phase']
    to: PaneRect
    durationMs: number
    fadeMs: number
  } | null {
    if (floatPaneMotion?.id !== id) return null
    return {
      phase: floatPaneMotion.phase,
      to: floatPaneMotion.to,
      durationMs: floatPaneMotion.durationMs,
      fadeMs: floatPaneMotion.fadeMs,
    }
  }

  function floatingPaneZ(id: PaneId): number {
    if (floatPaneMotion?.id === id) return 200
    return paneZ(id)
  }

  function applyFloatingMinimized(layout: PaneLayout, dock: DockLayoutState): PaneLayout {
    const result = ensureFloatingRailState(layout, dock)
    if (result.state.floatRects !== dock.floatRects) {
      dockState = result.state
      saveDockLayout(result.state)
    }
    return result.panes
  }

  function onClearProgram() {
    if (tabBlocked) return
    if (!doc) return
    const n = doc.events.filter((e) => e.kind === 'element' && e.element).length
    if (n === 0) {
      clearProgram()
      return
    }
    clearProgramElementCount = n
    clearProgramDiscardRecovery = false
    clearProgramSaveToFile = documentStorage.fsaaAvailable()
    clearProgramOpen = true
  }

  function cancelClearProgram() {
    clearProgramOpen = false
    clearProgramDiscardRecovery = false
  }

  async function confirmClearProgram() {
    clearProgramOpen = false
    const discard = clearProgramDiscardRecovery
    const saveToFile = clearProgramSaveToFile
    clearProgramDiscardRecovery = false
    clearProgramSaveToFile = documentStorage.fsaaAvailable()
    const before = get(program)
    clearProgram()
    if (saveToFile && before) {
      try {
        const current = get(program)
        if (current) {
          await saveBoundFileNow(
            current,
            async () => {
              const blob = programAudioBlob(get(loaded))
              return blob ? documentStorage.audioBytesFromBlob(blob) : undefined
            },
            () => getLoadedAudioMime(),
          )
        }
      } catch (err) {
        onExportStatus(err instanceof Error ? err.message : 'Could not save to file', 'error')
      }
    }
    if (discard) {
      await discardProgramRecovery(before?.documentId)
    }
  }

  function onKeydown(e: KeyboardEvent) {
    if (tabBlocked && e.key !== 'Escape') return
    const typing = isTypingTarget(e.target)

    if (e.key === 'Escape') {
      if (get(settingsOpen)) {
        closeSettings()
        return
      }
      if (editingTitle) return
      if (pathDrawing) {
        cancelPathDrawSession()
        return
      }
      if (get(placementAnchorPos)) {
        clearPlacementAnchor()
        return
      }
      if (placing) clearPlacement()
      else deselectAll()
      return
    }

    const meta = e.metaKey || e.ctrlKey
    if (meta && e.key === ',' && !typing) {
      e.preventDefault()
      toggleSettings()
      return
    }
    if (meta && e.key === 'n' && !typing) {
      e.preventDefault()
      void onNewProgram()
      return
    }
    if (!get(shortcutCaptureActive) && matchesTogglePaneLayoutChord(e) && !typing) {
      e.preventDefault()
      togglePaneLayoutFromShortcut()
      return
    }

    if (!get(shortcutCaptureActive) && !typing) {
      if (matchesPlayPauseKey(e)) {
        e.preventDefault()
        if (!e.repeat) spaceArmedForPlay = true
        return
      }
      if (doc && matchesPathDrawKey(e)) {
        e.preventDefault()
        togglePathDraw()
        return
      }
      if (doc && matchesNudgePlayheadBackKey(e)) {
        e.preventDefault()
        seek(nudgeSecByBeats(time, -1, doc.music.beatMap, doc.music.durationSec))
        return
      }
      if (doc && matchesNudgePlayheadForwardKey(e)) {
        e.preventDefault()
        seek(nudgeSecByBeats(time, 1, doc.music.beatMap, doc.music.durationSec))
        return
      }
    }

    if (typing || !doc) return

    if (meta && e.key === 'z' && !e.shiftKey) {
      e.preventDefault()
      undo()
      return
    }
    if (meta && e.key === 'z' && e.shiftKey) {
      e.preventDefault()
      redo()
      return
    }
    if (meta && e.key === 'y') {
      e.preventDefault()
      redo()
      return
    }

    if (meta && e.key === 'c' && sel) {
      e.preventDefault()
      copyEvent(sel)
      return
    }
    if (meta && e.key === 'v') {
      e.preventDefault()
      pasteEvent(undefined, time)
      return
    }
    if (meta && e.key === 'd' && sel) {
      e.preventDefault()
      duplicateEvent(sel)
      return
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) {
      e.preventDefault()
      deleteEvent(sel)
    }
  }

  function onKeyup(e: KeyboardEvent) {
    if (!matchesPlayPauseKey(e) || isTypingTarget(e.target) || get(shortcutCaptureActive)) {
      return
    }
    const panEngaged = get(spacePanEngaged)
    spacePanEngaged.set(false)
    const armed = spaceArmedForPlay
    spaceArmedForPlay = false
    if (!armed || panEngaged || !doc) return
    e.preventDefault()
    togglePlay()
  }

  function togglePathDraw() {
    if (pathDrawing) {
      disarmPathDrawSession()
      return
    }
    if (sel) beginPathDrawSession(sel)
  }

  function syncStudioSize() {
    if (!studioEl) return false
    const w = studioEl.clientWidth
    const h = studioEl.clientHeight
    if (w < 1 || h < 1) return false
    studioSize = { w, h }
    return true
  }

  /** Studio mounts inside `{#if doc}` — measure when it appears, not only onMount. */
  $effect(() => {
    if (!studioEl || !doc) return
    // The whole body runs untracked: this effect's only real dependency is studioEl/doc
    // above (which decide whether it runs at all) — every read below (studioSize, panes,
    // dockState, paneLayoutMode…) is either written by this same effect or irrelevant to
    // when it should re-run. Resize ticks come from the ResizeObserver, not from Svelte
    // reactivity, so tracking any of these would mean this effect re-triggers on its own
    // writes — exactly what trips Svelte's effect_update_depth_exceeded guard.
    const measure = () =>
      untrack(() => {
        if (!syncStudioSize()) return
        if (!studioLayoutReady) {
          if (paneLayoutMode === 'floating') {
            panes = applyFloatingMinimized(loadPaneLayout(studioSize.w, studioSize.h), dockState)
          } else {
            dockState = loadDockLayout(studioSize.w, studioSize.h)
          }
          studioLayoutReady = true
        } else if (paneLayoutMode === 'floating') {
          // Floating pane positions are absolute px — nothing else keeps them on-screen,
          // or tracking the bottom/right edge, as the studio workspace resizes.
          const dw = studioSize.w - lastStudioSize.w
          const dh = studioSize.h - lastStudioSize.h
          const next = { ...panes }
          let changed = false
          for (const id of Object.keys(next) as PaneId[]) {
            let rect = next[id]
            // timeline/protocol are the edge-hugging panes (see DEFAULT's negative-sentinel
            // anchors in layout.ts) — shift them with the edge on every resize, not just
            // when they'd overflow, so growing back out doesn't strand them mid-canvas.
            if (id === 'protocol' && dw !== 0) rect = { ...rect, x: rect.x + dw }
            if (id === 'timeline' && dh !== 0) rect = { ...rect, y: rect.y + dh }
            // Deliberately NOT tracking timeline's width live: it feeds TrackTimeline's own
            // separate ResizeObserver, which redoes its full ruler/tick layout on every
            // change — expensive enough to jank a live window drag. The clamp below still
            // shrinks it immediately if it would overflow; it just won't grow back to fill
            // the edge until the next explicit resize/drag of the pane itself.
            const clamped = clampPane(rect, studioSize.w, studioSize.h)
            if (clamped.x !== next[id].x || clamped.y !== next[id].y || clamped.w !== next[id].w || clamped.h !== next[id].h) {
              next[id] = clamped
              changed = true
            }
          }
          if (changed) panes = next
        }
        lastStudioSize = { w: studioSize.w, h: studioSize.h }
        snapGuides = []
      })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(studioEl)
    return () => ro.disconnect()
  })

  function focusPane(id: PaneId) {
    paneStack = focusPaneStack(paneStack, id)
  }

  function paneZ(id: PaneId) {
    return paneZIndex(paneStack, id)
  }

  function floatingPaneAt(id: PaneId): PaneRect {
    return floatingExpandedPaneRect(panes[id], id, dockState, paneLayoutMode)
  }

  function dragPane(id: PaneId, x: number, y: number) {
    if (studioSize.w < 1) return
    const base = { ...panes[id], y }
    const rect = {
      ...base,
      x: clampExpandedPaneX(x, base, id, dockState, paneLayoutMode),
    }
    panes = { ...panes, [id]: rect }
    snapGuides = snapGuidesForPane(rect, panes, id, studioSize.w, studioSize.h)
  }

  function releasePane(id: PaneId, x: number, y: number) {
    snapGuides = []
    const base = { ...panes[id], y }
    const snapped = snapPaneRect(
      {
        ...base,
        x: clampExpandedPaneX(x, base, id, dockState, paneLayoutMode),
      },
      panes,
      id,
      studioSize.w,
      studioSize.h,
    )
    snapped.x = clampExpandedPaneX(snapped.x, snapped, id, dockState, paneLayoutMode)
    panes = { ...panes, [id]: snapped }
    if (shouldPersistFloatingLayout(paneLayoutMode)) savePaneLayout(panes)
  }

  function dragResizePane(id: PaneId, w: number, h: number) {
    const rect = { ...panes[id], w, h }
    panes = { ...panes, [id]: rect }
    snapGuides = snapGuidesForPaneResize(rect, panes, id, studioSize.w, studioSize.h)
  }

  function releaseResizePane(id: PaneId, w: number, h: number) {
    snapGuides = []
    const snapped = snapPaneResize({ ...panes[id], w, h }, panes, id, studioSize.w, studioSize.h)
    panes = { ...panes, [id]: snapped }
    if (shouldPersistFloatingLayout(paneLayoutMode)) savePaneLayout(panes)
  }

  onMount(() => {
    const startAutosave = () =>
      documentStorage.initAutosave(
        program,
        () => programAudioBlob(get(loaded)),
        () => get(program)?.music?.sourceLabel ?? get(program)?.meta?.title,
        () => getLoadedAudioMime(),
      )
    let stopAutosave = startAutosave()

    // A blocked tab must not save either: its copy goes stale while the other tab edits.
    const tabLock = initTabLock((blocked) => {
      if (blocked) {
        tabBlocked = true
        stopAutosave()
      } else if (get(program)) {
        tabFreed = true
      } else {
        tabBlocked = false
        stopAutosave = startAutosave()
      }
    })

    void (async () => {
      await ensureAthleteProfile()
      // A .edges double-clicked in Finder. Resolves to nothing on the web and whenever the OS
      // handed us no file, so this is a no-op there rather than a branch.
      const osOpened = await openOsHandedFile()
      // A .edges handed over by the receive surface or a drop on the landing page. Only when the
      // OS did not already give us one — two programs cannot be on screen, and the file the coach
      // just double-clicked is the more deliberate of the two.
      if (!osOpened) await openReceivedProgram()
      bootComplete = true
    })()

    // The same double-click while the app is *already running*. onMount fires once, so without
    // this the OS queued a path that nothing ever popped and the window just sat there.
    const stopPendingOpen = documentStorage.subscribePendingOpen(() => {
      void openOsHandedFile()
    })

    // Drag a .edges from Mail or Finder straight onto the window. Also suppresses the browser's
    // default, which is to navigate away to the dropped file and take the app with it.
    const stopProgramDrop = installProgramDropTarget(document, {
      onFile: (file) => void onProgramDropped(file),
      onDragChange: (active) => {
        programDropActive = active
      },
      onReject: (message) => onExportStatus(message, 'error'),
    })

    window.addEventListener(LAYOUT_GEOMETRY_RESET_EVENT, onLayoutGeometryReset)
    const stopRippleHold = installRippleHoldListeners(() => get(studioShortcuts).rippleHoldCode)

    return () => {
      stopAutosave()
      tabLock?.close()
      stopRippleHold()
      stopPendingOpen()
      stopProgramDrop()
      window.removeEventListener(LAYOUT_GEOMETRY_RESET_EVENT, onLayoutGeometryReset)
    }
  })

  async function onLibraryContinue(documentId: string) {
    bootUserAction = true
    try {
      const recovery = await documentStorage.listRecoveryPrograms()
      const entry = recovery.find((r) => r.documentId === documentId)
      const label = entry?.title?.trim() || 'Program'
      await enterStudioWithHandoff(label, async () => {
        const pkg = await restoreFromRecovery(documentId)
        if (!pkg) {
          onExportStatus('Could not restore program', 'error')
          return
        }
        onExportStatus(null)
        await recordLibraryRecent(
          pkg,
          pkg.manifest.program.title
            ? `${pkg.manifest.program.title}.edges`
            : documentStorage.exportFilename(pkg.program.meta?.title),
        )
        await ensureAthleteProfile()
      })
    } catch (err) {
      onExportStatus(err instanceof Error ? err.message : 'Could not restore program', 'error')
    }
  }

  function libraryHandoffLabel(row: LibraryProgramRef): string {
    return row.title?.trim() || row.displayName.replace(/\.edges$/i, '') || 'Program'
  }

  async function enterStudioWithHandoff(label: string, action: () => Promise<void>) {
    if (doc) {
      await action()
      return
    }
    await runSurfaceHandoff(label, 'to-studio', action, (state) => {
      surfaceHandoff = state
    })
  }

  async function returnLibraryWithHandoff(action: () => Promise<void>) {
    if (!doc) {
      await action()
      return
    }
    const label = get(program)?.meta?.title?.trim() || 'Program'
    await runSurfaceHandoff(label, 'to-library', action, (state) => {
      surfaceHandoff = state
    })
  }

  function onLayoutGeometryReset() {
    dockState = loadDockLayout(studioSize.w, studioSize.h)
    if (studioSize.w > 0 && studioSize.h > 0) {
      const layout = loadPaneLayout(studioSize.w, studioSize.h)
      panes =
        paneLayoutMode === 'floating'
          ? applyFloatingMinimized(layout, dockState)
          : layout
    }
  }

  /**
   * Open a `.edges` the OS handed us — double-clicked in Finder, at launch or while running.
   *
   * Deliberately swallows failures: a corrupt or unreadable file must leave the coach in the
   * library with a working app, never on a white screen at the boards (E7). The failure surfaces
   * through the normal open path when they try it themselves.
   */
  async function openOsHandedFile(): Promise<boolean> {
    try {
      const result = await openPendingOsFile({ checkpointBefore: get(program) })
      if (!result) return false
      // Only once a file actually opened. Setting it on the empty path would block the normal
      // boot restore for every launch that was not a double-click.
      bootUserAction = true
      onExportStatus(null)
      if (result.consent) fileSaveConsent = result.consent
      await recordLibraryRecent(
        result.pkg,
        result.fileName ?? documentStorage.exportFilename(result.pkg.program.meta?.title),
      )
      await ensureAthleteProfile()
      return true
    } catch {
      /* fall through to the library */
      return false
    }
  }

  /**
   * Open a `.edges` handed over by the receive surface, or dropped on the landing page.
   *
   * No `recordLibraryRecent` here, deliberately: it is not in her library until she keeps it. It
   * has no file behind it either, so durability reads honestly as a browser copy and the Keep
   * action stays on screen.
   *
   * Failures are shown rather than swallowed — unlike the OS path, she just dropped this file, so
   * silence would read as the app ignoring her.
   */
  async function openReceivedProgram(): Promise<boolean> {
    try {
      const result = await openIncomingProgram({ checkpointBefore: get(program) })
      if (!result) return false
      await adoptReceivedProgram(result.pkg, result.bytes, result.fileName ?? 'program.edges')
      return true
    } catch (err) {
      onExportStatus(
        err instanceof Error ? err.message : 'Could not open that program',
        'error',
      )
      return false
    }
  }

  /**
   * Put a just-arrived program into the "received but not kept" state.
   *
   * Shared by the two ways one can arrive: handed over by the receive surface, or dropped straight
   * onto the Studio window.
   */
  async function adoptReceivedProgram(
    pkg: LoadedPackage,
    bytes: Uint8Array,
    fileName: string,
  ): Promise<void> {
    bootUserAction = true
    receivedDocumentId = pkg.program.documentId ?? null
    receivedBytes = bytes
    receivedFileName = fileName
    // Carried from what actually arrived, so a file sent with music keeps its music on save.
    receivedPackPolicy = packPolicyFromFile(pkg)
    receiveHasLibrary = await coachHasPrograms(receivedDocumentId)
    onExportStatus(null)
    await ensureAthleteProfile()
  }

  /** A `.edges` dropped onto the Studio window — no navigation needed, it opens in place. */
  async function onProgramDropped(file: File): Promise<void> {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const result = await openEdgesFile(file, { checkpointBefore: get(program) })
      await adoptReceivedProgram(result.pkg, bytes, file.name)
    } catch (err) {
      onExportStatus(
        err instanceof Error ? err.message : 'Could not open that program',
        'error',
      )
    }
  }

  /**
   * Has this coach anything of her own yet? Decides Keep's wording, nothing else.
   *
   * `exceptDocumentId` is the program that just arrived. By the time this runs, autosave has
   * already written its browser recovery copy, so it appears in the library list — and without
   * excluding it a first-time coach is told to "Add to my library" when the only thing in that
   * library is the file she is being asked about.
   */
  async function coachHasPrograms(exceptDocumentId: string | null): Promise<boolean> {
    try {
      const vault = await documentStorage.getVaultBinding()
      if (vault) return true
      const list = await documentStorage.listLibraryPrograms()
      return list.programs.some(
        (row) => !row.isDemoSample && row.documentId !== exceptDocumentId,
      )
    } catch {
      return false
    }
  }

  function clearReceived() {
    receivedDocumentId = null
    receivedBytes = null
    receivedPackPolicy = undefined
    duplicateExisting = null
  }

  /**
   * Land the received program on disk. `resolution` is set only on the second pass, after she has
   * answered the duplicate question.
   */
  async function onKeepProgram(resolution?: 'replace' | 'keep-both') {
    if (!receivedBytes || !receivedDocumentId || keepBusy) return
    // Captured before the await. The state can be cleared while the save dialog is open, and the
    // download below must not end up reading a null that used to be a program.
    const bytes = receivedBytes
    const documentId = receivedDocumentId
    keepBusy = true
    try {
      const outcome = await keepProgram({
        documentId,
        bytes,
        displayName: receivedFileName,
        packPolicy: receivedPackPolicy,
        resolution,
      })

      if (outcome.kind === 'duplicate') {
        duplicateExisting = outcome.existing
        return
      }
      // She dismissed the save dialog or declined the folder prompt — leave the banner up so the
      // program is not silently stranded.
      if (outcome.kind === 'cancelled') {
        duplicateExisting = null
        return
      }

      // Safari and Firefox cannot bind a file, so the honest outcome is a download. Durability is
      // untouched by that — the hint keeps saying the program is a browser copy, because it is.
      if (outcome.kind === 'unsupported') {
        documentStorage.downloadPackage(bytes, outcome.displayName)
      }

      const pkg = get(loaded)
      if (pkg) await recordLibraryRecent(pkg, outcome.displayName)
      hasFileBinding = outcome.kind === 'kept'
      onExportStatus(
        outcome.kind === 'kept'
          ? `Saved to ${outcome.displayName}${outcome.inVault ? ' in your programs folder' : ''}`
          : `Downloaded ${outcome.displayName} — keep it somewhere you will find it again`,
      )
      clearReceived()
      await libraryScreen?.refreshLibrary()
    } catch (err) {
      onExportStatus(
        err instanceof Error ? err.message : 'Could not save that program',
        'error',
      )
    } finally {
      keepBusy = false
    }
  }

  /**
   * Dismissing only takes the bar away — the program stays open and editable, held in the browser
   * recovery copy. The durability hint keeps telling the truth about it not being on disk.
   */
  function onDismissReceive() {
    clearReceived()
  }

  function onOpen() {
    bootUserAction = true
    void (async () => {
      if (documentStorage.fsaaAvailable()) {
        try {
          const result = await openEdgesViaNativePicker({ checkpointBefore: get(program) })
          if (!result) return
          onExportStatus(null)
          if (result.consent) fileSaveConsent = result.consent
          await recordLibraryRecent(
            result.pkg,
            result.fileName ??
              result.consent?.fileName ??
              documentStorage.exportFilename(result.pkg.program.meta?.title),
          )
          await ensureAthleteProfile()
          return
        } catch (err) {
          onExportStatus(err instanceof Error ? err.message : 'Could not open file', 'error')
          return
        }
      }
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.edges,application/zip'
      input.onchange = async () => {
        const file = input.files?.[0]
        if (!file) return
        try {
          const result = await openEdgesFile(file, { checkpointBefore: get(program) })
          onExportStatus(null)
          await recordLibraryRecent(result.pkg, file.name)
          await ensureAthleteProfile()
        } catch (err) {
          onExportStatus(err instanceof Error ? err.message : 'Could not open file', 'error')
        }
      }
      input.click()
    })()
  }

  async function onGoToLibrary() {
    bootUserAction = true
    await returnLibraryWithHandoff(() => returnToLibrary())
  }

  async function onLibraryOpenProgram(row: LibraryProgramRef) {
    bootUserAction = true
    try {
      await enterStudioWithHandoff(libraryHandoffLabel(row), async () => {
        if (row.isDemoSample) {
          const pkg = await openSampleProgram({ checkpointBefore: get(program) })
          onExportStatus(null)
          await recordLibraryRecent(pkg, row.displayName)
          dismissLibraryDemo()
          markLibraryIntroSeen()
          await ensureAthleteProfile()
          return
        }
        const result = await openLibraryProgramRow(row)
        if (!result) return
        onExportStatus(null)
        if (result.consent) fileSaveConsent = result.consent
        await recordLibraryRecent(result.pkg, row.displayName)
        await ensureAthleteProfile()
      })
    } catch (err) {
      onExportStatus(err instanceof Error ? err.message : 'Could not open program', 'error')
    }
  }

  function onLibraryRelocate(row: LibraryProgramRef) {
    fileSaveConsent = relocatePrompt(row.documentId, row.displayName)
  }

  async function onLibraryRemoveFromLibrary(documentId: string) {
    if (documentId === LIBRARY_DEMO_DOCUMENT_ID) {
      dismissLibraryDemo()
      markLibraryIntroSeen()
      await libraryScreen?.refreshLibrary()
      return
    }
    await documentStorage.removeLibraryProgram(documentId)
    await libraryScreen?.refreshLibrary()
  }

  async function onAllowFileSaveConsent() {
    const consent = fileSaveConsent
    if (!consent) return
    fileSaveConsent = null

    if (consent.mode === 'relocate') {
      fileConsentAuthorizing = true
      dismissedRelocateIds.delete(consent.documentId)
      try {
        const ok = await relocateBoundFile(consent.documentId, consent.packPolicy)
        if (!ok) {
          dismissedRelocateIds.add(consent.documentId)
          onExportStatus('Could not link to a file. Use the status bar to try again.', 'error')
        }
      } catch (err) {
        dismissedRelocateIds.add(consent.documentId)
        onExportStatus(err instanceof Error ? err.message : 'Could not link to file', 'error')
      } finally {
        fileConsentAuthorizing = false
      }
      return
    }

    fileConsentAuthorizing = true
    dismissedFileConsentIds.delete(consent.documentId)
    try {
      const ok = await grantFileWriteConsent(consent)
      if (!ok) {
        dismissedFileConsentIds.add(consent.documentId)
        onExportStatus('File saving was not authorized. Use the status bar to try again.', 'error')
      }
    } catch (err) {
      dismissedFileConsentIds.add(consent.documentId)
      onExportStatus(err instanceof Error ? err.message : 'Could not authorize file saving', 'error')
    } finally {
      fileConsentAuthorizing = false
    }
  }

  function onSkipFileSaveConsent() {
    const consent = fileSaveConsent
    if (consent?.mode === 'relocate') {
      dismissedRelocateIds.add(consent.documentId)
    } else if (consent) {
      dismissedFileConsentIds.add(consent.documentId)
      if (consent.mode === 'open') {
        persistDismissedOpenConsent(consent.documentId)
      }
    }
    skipFileWriteConsent(consent?.mode)
    fileSaveConsent = null
  }

  async function reopenFileSaveConsent() {
    const id = doc?.documentId
    if (!id || fileConsentAuthorizing) return
    dismissedFileConsentIds.delete(id)
    clearDismissedOpenConsent(id)
    const consent = await fileWriteConsentIfNeeded(id)
    if (consent) fileSaveConsent = consent
  }

  async function saveToNewFile() {
    if (tabBlocked || fileConsentAuthorizing) return
    fileConsentAuthorizing = true
    try {
      const saved = await saveOpenProgramToNewFile()
      if (!saved) return
      hasFileBinding = true
      const pkg = get(loaded)
      if (pkg) await recordLibraryRecent(pkg, saved.displayName)
      onExportStatus(
        saved.songLeftOut
          ? `Saved to ${saved.displayName} without the song. Share with “Include music” makes a copy that has it.`
          : `Saved to ${saved.displayName}`,
      )
    } catch (err) {
      onExportStatus(err instanceof Error ? err.message : 'Could not save to a file', 'error')
    } finally {
      fileConsentAuthorizing = false
    }
  }

  async function reopenRelocatePrompt() {
    const id = doc?.documentId
    if (!id || fileConsentAuthorizing) return
    dismissedRelocateIds.delete(id)
    const consent = await relocatePromptIfBound(id)
    if (consent) fileSaveConsent = consent
  }

  async function onNewProgram() {
    bootUserAction = true
    const current = get(program)
    if (scoredElementCount(current) > 0) {
      newProgramReplaceOpen = true
      return
    }
    await beginNewProgram()
  }

  function cancelNewProgramReplace() {
    newProgramReplaceOpen = false
  }

  async function confirmNewProgramReplace() {
    newProgramReplaceOpen = false
    await beginNewProgram()
  }

  async function beginNewProgram() {
    if (documentStorage.fsaaAvailable()) {
      newProgramSuggestedName = suggestedNewProgramFilename()
      newProgramSaveOpen = true
      return
    }
    await finishNewProgram()
  }

  function cancelNewProgramSave() {
    newProgramSaveOpen = false
  }

  async function confirmNewProgramSave() {
    newProgramSaveOpen = false
    await finishNewProgram()
  }

  async function finishNewProgram() {
    await createNewProgram()
    const pkg = get(loaded)
    if (pkg?.program.documentId) {
      const binding = await documentStorage.getFileBinding(pkg.program.documentId)
      await recordLibraryRecent(
        pkg,
        binding?.displayName ?? documentStorage.exportFilename(pkg.program.meta?.title),
      )
    }
  }

  function onExportStatus(text: string | null, kind: 'info' | 'error' = 'info') {
    if (!text) {
      shareMessage = null
      shareError = null
      return
    }
    if (kind === 'error') {
      shareError = text
      shareMessage = null
    } else {
      shareMessage = text
      shareError = null
    }
  }

  function togglePlay() {
    if (!audioEl) return
    if (playing) {
      audioEl.pause()
      isPlaying.set(false)
    } else {
      const audDur = audioEl.duration
      if (Number.isFinite(audDur) && audDur > 0) {
        audioEl.currentTime = Math.min(time, Math.max(0, audDur - 0.001))
      }
      audioEl.play()
      isPlaying.set(true)
    }
  }

  function onTimeUpdate() {
    if (!audioEl || !playing || scrubbing) return
    currentTime.set(audioEl.currentTime)
  }

  function onAudioLoadedMetadata() {
    if (!audioEl || !doc) return
    const audDur = audioEl.duration
    if (!Number.isFinite(audDur) || audDur <= 0) return
    const docDur = doc.music.durationSec
    if (Math.abs(audDur - docDur) > 0.1) {
      const nextDur = Math.round(audDur * 1000) / 1000
      updateProgram(
        (d) => ({
          ...d,
          music: { ...d.music, durationSec: nextDur },
        }),
        { recordHistory: true },
      )
      const t = get(currentTime)
      if (t > nextDur) currentTime.set(nextDur)
    }
  }

  function seek(sec: number) {
    const max = doc?.music.durationSec ?? sec
    const t = Math.max(0, Math.min(max, sec))
    scrubbing = true
    currentTime.set(t)
    if (audioEl) {
      const audDur = audioEl.duration
      if (Number.isFinite(audDur) && audDur > 0) {
        audioEl.currentTime = Math.min(t, Math.max(0, audDur - 0.001))
      } else {
        audioEl.currentTime = t
      }
    }
    window.setTimeout(() => {
      scrubbing = false
    }, 50)
  }

  function select(id: string) {
    if (pathDrawing && id !== sel) {
      disarmPathDrawSession()
    }
    selectedAnnotationId.set(null)
    selectedId.set(id)
  }

  function moveEventTime(id: string, startSec: number) {
    moveEventStart(id, startSec, { recordHistory: false, silent: true })
  }

  function resizeEventTimeLive(id: string, edge: 'start' | 'end', pointerSec: number) {
    resizeEventTime(id, edge, pointerSec, { recordHistory: false, silent: true })
  }

  function beginTitleEdit() {
    if (!doc) return
    titleDraft = doc.meta?.title ?? 'Untitled program'
    editingTitle = true
  }

  function commitTitleEdit() {
    if (!editingTitle) return
    editingTitle = false
    setProgramTitle(titleDraft)
  }

  function cancelTitleEdit() {
    editingTitle = false
    titleDraft = doc?.meta?.title ?? ''
  }

  function onTitleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault()
      commitTitleEdit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      cancelTitleEdit()
    }
  }
</script>

<svelte:window onkeydown={onKeydown} onkeyup={onKeyup} />

<div class="app" class:surface-handoff-active={Boolean(surfaceHandoff)}>
  <a href="#studio-main" class="skip-link">Skip to workspace</a>
  <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
    {statusAnnouncement}
  </div>
  <StudioTopBar
    libraryMode={libraryActive}
    vaultName={libraryVaultName}
    scanSkipped={libraryScanSkipped}
    libraryScanning={libraryScanning}
    libraryLoading={libraryLoading}
    undoOk={undoOk}
    redoOk={redoOk}
    hasDoc={Boolean(doc)}
    hasSelection={Boolean(sel)}
    onUndo={undo}
    onRedo={redo}
    onNewProgram={onNewProgram}
    onOpen={onOpen}
    onGoToLibrary={onGoToLibrary}
    onChooseVault={() => void libraryScreen?.chooseVault()}
    onRescanVault={() => void libraryScreen?.rescanVault()}
    onVersions={() => (versionsOpen = true)}
    onOpenSettings={() => openSettings()}
    onOpenHelp={() => openHelp()}
    onClearProgram={onClearProgram}
    onClearIce={clearIce}
    onDeselect={deselectAll}
    onStatus={onExportStatus}
  >
    {#snippet context()}
      {#if placing}
        <span class="place-hint">
          Drag {placeLabel} on rink to position · Esc to cancel
          {#if physicsHint}
            <span class="physics-inline {physicsHintClass(physicsHint.severity)}">
              · {physicsHint.message}
            </span>
          {/if}
        </span>
      {:else if pathDrawing}
        <span class="place-hint">{pathDrawEditing ? 'Editing' : 'Drawing'} path for {pathDrawLabel} · Esc to cancel</span>
      {:else if placementMsg}
        <span class="place-hint">{placementMsg}</span>
      {:else if timelineMsg}
        <span class="place-hint warn">{timelineMsg}</span>
      {:else if shareMessage}
        <span class="place-hint">{shareMessage}</span>
      {:else if shareError}
        <span class="place-hint warn">{shareError}</span>
      {:else if chapterView}
        <span class="place-hint">Chapter · {chapterView.label} ({chapterView.startSec.toFixed(0)}–{chapterView.endSec.toFixed(0)}s)</span>
      {:else if editingTitle && doc}
        <input
          bind:this={titleInput}
          class="title-input data"
          bind:value={titleDraft}
          onkeydown={onTitleKeydown}
          onblur={commitTitleEdit}
          aria-label="Program title"
        />
      {:else if doc}
        <button type="button" class="title-btn data" onclick={beginTitleEdit} title="Click to rename">
          {doc.meta?.title ?? 'Untitled program'}
        </button>
        <ProgramSegmentControl disabled={placing || pathDrawing} />
        <PaneLayoutSegmentControl disabled={placing || pathDrawing} />
        <SkaterPinToggle disabled={placing || pathDrawing} />
        {#if tabFreed}
          <button type="button" class="save-hint save-hint-btn warn" onclick={() => location.reload()}>
            · The other EDGES tab is closed. Reload to edit here
          </button>
        {:else if tabBlocked}
          <span class="save-hint warn"> · Another EDGES tab is open — editing is disabled here</span>
        {:else if fileConsentAuthorizing}
          <span class="save-hint"> · Authorizing file access…</span>
        {:else}
          {#if durabilityState === 'file_missing'}
            <button type="button" class="save-hint save-hint-btn warn" onclick={reopenRelocatePrompt}>
              · File not found — choose again
            </button>
          {:else if durabilityState === 'file_permission_needed'}
            <button type="button" class="save-hint save-hint-btn warn" onclick={reopenFileSaveConsent}>
              · Allow saving to your file
            </button>
          {:else}
            {@const hint = durabilityHint(durabilityState, durabilityAtMs, formatVersionWhen)}
            {#if hint}
              <span
                class="save-hint {durabilityState === 'file_error' || durabilityState === 'cache_error' ? 'warn' : ''}"
              >
                · {hint}
              </span>
            {:else if saveStatus === 'saving'}
              <span class="save-hint"> · Saving…</span>
            {:else if saveStatus === 'saved' && saveAt}
              <span class="save-hint"> · Saved {formatVersionWhen(saveAt)}</span>
            {:else if saveStatus === 'error'}
              <span class="save-hint warn"> · Save failed</span>
            {/if}
          {/if}
        {/if}
        {#if packageWarn}
          <span class="save-hint warn"> · {packageWarn}</span>
        {/if}
        {#if showFsaaNudge}
          <span class="save-hint"> · {FSAA_NUDGE_COPY}</span>
          <button type="button" class="save-hint save-hint-btn" onclick={saveToNewFile}>
            Save to file…
          </button>
          <button type="button" class="save-hint save-hint-btn" onclick={onDismissFsaaNudge}>
            Dismiss
          </button>
        {/if}
        {#if musicWarn}
          <span class="save-hint warn"> · {musicWarn}</span>
        {/if}
      {:else if !libraryActive}
        No program open
      {/if}
    {/snippet}
  </StudioTopBar>

  <VersionHistoryPanel open={versionsOpen} onClose={() => (versionsOpen = false)} />
  {#if programDropActive}
    <div class="drop-veil" aria-hidden="true">
      <p class="drop-veil-label">Drop the program to open it</p>
    </div>
  {/if}

  {#if duplicateExisting}
    <DuplicateProgramDialog
      existing={duplicateExisting}
      onReplace={() => void onKeepProgram('replace')}
      onKeepBoth={() => void onKeepProgram('keep-both')}
      onCancel={() => (duplicateExisting = null)}
    />
  {/if}

  {#if fileSaveConsent}
    <FileSaveConsentDialog
      consent={fileSaveConsent}
      onAllow={onAllowFileSaveConsent}
      onSkip={onSkipFileSaveConsent}
    />
  {/if}
  <MusicBeatPanel open={musicBeatOpen} onClose={() => (musicBeatOpen = false)} />
  <SettingsShell />
  <HelpShell />
  <ChapterCreateDialog />
  <NoteCreateDialog />
  <ConfirmDialog
    open={clearProgramOpen}
    title="Clear program?"
    message={`Remove all ${clearProgramElementCount} element(s) from the timeline, rink, and protocol? Unless you opt in below, Undo and Versions can recover earlier states.`}
    confirmLabel="Clear program"
    cancelLabel="Cancel"
    danger={true}
    onConfirm={confirmClearProgram}
    onCancel={cancelClearProgram}
  >
    {#snippet extra()}
      <label class="clear-program-discard">
        <input type="checkbox" bind:checked={clearProgramDiscardRecovery} />
        <span>Discard undo history and saved versions</span>
      </label>
      {#if clearProgramDiscardRecovery}
        <p class="clear-program-discard-note">
          Recovery will be permanently removed from this device.
        </p>
      {/if}
      {#if documentStorage.fsaaAvailable()}
        <label class="clear-program-discard">
          <input type="checkbox" bind:checked={clearProgramSaveToFile} />
          <span>Also save to file</span>
        </label>
      {/if}
    {/snippet}
  </ConfirmDialog>
  <ConfirmDialog
    open={newProgramReplaceOpen}
    title="Start a new program?"
    message="Autosave keeps your work in this browser; Versions can recover earlier states. The current program will be checkpointed before you continue."
    confirmLabel="New program"
    cancelLabel="Cancel"
    onConfirm={confirmNewProgramReplace}
    onCancel={cancelNewProgramReplace}
  />
  <NewProgramDialog
    open={newProgramSaveOpen}
    suggestedFileName={newProgramSuggestedName}
    onConfirm={confirmNewProgramSave}
    onCancel={cancelNewProgramSave}
  />
  <ConfirmDialog
    open={categorySync != null}
    title="Update compliance profile to match athlete?"
    message={categorySync
      ? `${categorySync.athleteLabel}'s level resolves to a different profile than this program is currently using (${categorySync.previousRulesetId} → ${categorySync.resolvedId ?? 'no matching profile'}). Update the program to match?`
      : ''}
    confirmLabel="Update profile"
    cancelLabel="Keep current"
    onConfirm={confirmPendingCategorySync}
    onCancel={cancelPendingCategorySync}
  />

  {#if surfaceHandoff}
    <SurfaceHandoffOverlay />
  {/if}

  {#if doc}
    {@const programDoc = doc}
    <main
      id="studio-main"
      class="studio-root studio-field"
      class:tab-blocked={tabBlocked}
      bind:this={studioEl}
      in:studioSurfaceIn
      out:studioSurfaceOut
    >
      <!-- Inside the studio surface, not the app root: `.studio-root` is the positioned box that
           starts *below* the top bar, so absolute placement here clears the title and controls
           without anyone having to hard-code the top bar's height. -->
      {#if showReceiveBanner}
        <ReceiveBanner
          fileName={receivedFileName}
          hasLibrary={receiveHasLibrary}
          canBindFile={documentStorage.fsaaAvailable()}
          busy={keepBusy}
          onKeep={() => void onKeepProgram()}
          onDismiss={onDismissReceive}
        />
      {/if}
      {#if paneLayoutMode === 'docked'}
        <DockStudioShell
          {dockState}
          studioW={studioSize.w}
          studioH={studioSize.h}
          onDockChange={onDockChange}
        >
          {#snippet athlete()}
            <AthletePane selected={sel} />
          {/snippet}
          {#snippet builder()}
            <BuilderPane selected={sel} {pathDrawing} onTogglePathDraw={togglePathDraw} />
          {/snippet}
          {#snippet protocol()}
            <ProtocolPanel doc={programDoc} selected={sel} onSelect={select} />
          {/snippet}
          {#snippet timeline()}
            <TrackTimeline
              doc={programDoc}
              playheadSec={time}
              nextInsertSec={insertAt}
              selected={sel}
              onSelect={select}
              onSeek={seek}
              onMoveEvent={moveEventTime}
              onResizeEvent={resizeEventTimeLive}
            />
          {/snippet}
          {#snippet timelineHeaderStart()}
            <TimelineRippleToggle />
          {/snippet}
          {#snippet timelineHeaderEnd()}
            <TimelineTransportBar
              doc={programDoc}
              timeSec={time}
              {playing}
              hasAudio={Boolean(audioSrc)}
              onTogglePlay={togglePlay}
              onStatus={onExportStatus}
              onOpenBeatEditor={() => (musicBeatOpen = true)}
            />
          {/snippet}
          {#snippet canvas()}
            <RinkStage
              doc={programDoc}
              selected={sel}
              drawMode={drawing}
              playheadSec={time}
              isPlaying={playing}
              onSelect={select}
            />
          {/snippet}
        </DockStudioShell>
      {:else}
        <div class="studio floating">
          <InfiniteCanvas>
            {#snippet children()}
              <RinkStage
                doc={programDoc}
                selected={sel}
                drawMode={drawing}
                playheadSec={time}
                isPlaying={playing}
                onSelect={select}
              />
            {/snippet}
          </InfiniteCanvas>

          {#if snapGuides.length}
            <div class="snap-guides" aria-hidden="true">
              {#each snapGuides as guide (guide.axis + guide.value)}
                {#if guide.axis === 'x'}
                  <div class="snap-guide v" style="left:{guide.value}px"></div>
                {:else}
                  <div class="snap-guide h" style="top:{guide.value}px"></div>
                {/if}
              {/each}
            </div>
          {/if}

          <FloatingPaneRail
            dockState={dockState}
            hiddenPaneId={floatPaneMotion?.phase === 'expanding' ? floatPaneMotion.id : null}
            onExpand={togglePaneMinimize}
          />

          {#if showFloatingPane('timeline')}
          <FloatingPane
            title="Timeline"
            x={floatingPaneAt('timeline').x}
            y={panes.timeline.y}
            w={panes.timeline.w}
            h={panes.timeline.h}
            minimized={false}
            zIndex={floatingPaneZ('timeline')}
            floatAnim={floatPaneAnim('timeline')}
            onFloatAnimEnd={() => onFloatPaneAnimEnd('timeline')}
            onToggleMinimize={() => togglePaneMinimize('timeline')}
            onFocus={() => focusPane('timeline')}
            onMove={(x, y) => dragPane('timeline', x, y)}
            onMoveEnd={(x, y) => releasePane('timeline', x, y)}
            onResize={(w, h) => dragResizePane('timeline', w, h)}
            onResizeEnd={(w, h) => releaseResizePane('timeline', w, h)}
          >
            {#snippet headerStart()}
              <TimelineRippleToggle />
            {/snippet}
            {#snippet headerEnd()}
              <TimelineTransportBar
                doc={programDoc}
                timeSec={time}
                {playing}
                hasAudio={Boolean(audioSrc)}
                onTogglePlay={togglePlay}
                onStatus={onExportStatus}
                onOpenBeatEditor={() => (musicBeatOpen = true)}
              />
            {/snippet}
            <TrackTimeline
              doc={programDoc}
              playheadSec={time}
              nextInsertSec={insertAt}
              selected={sel}
              onSelect={select}
              onSeek={seek}
              onMoveEvent={moveEventTime}
              onResizeEvent={resizeEventTimeLive}
            />
          </FloatingPane>
          {/if}

          {#if showFloatingPane('protocol')}
          <FloatingPane
            title="Protocol"
            x={floatingPaneAt('protocol').x}
            y={panes.protocol.y}
            w={panes.protocol.w}
            h={panes.protocol.h}
            minimized={false}
            zIndex={floatingPaneZ('protocol')}
            floatAnim={floatPaneAnim('protocol')}
            onFloatAnimEnd={() => onFloatPaneAnimEnd('protocol')}
            onToggleMinimize={() => togglePaneMinimize('protocol')}
            onFocus={() => focusPane('protocol')}
            onMove={(x, y) => dragPane('protocol', x, y)}
            onMoveEnd={(x, y) => releasePane('protocol', x, y)}
            onResize={(w, h) => dragResizePane('protocol', w, h)}
            onResizeEnd={(w, h) => releaseResizePane('protocol', w, h)}
          >
            <ProtocolPanel doc={programDoc} selected={sel} onSelect={select} />
          </FloatingPane>
          {/if}

          {#if showFloatingPane('athlete')}
          <FloatingPane
            title="Context"
            x={floatingPaneAt('athlete').x}
            y={panes.athlete.y}
            w={panes.athlete.w}
            h={panes.athlete.h}
            minimized={false}
            zIndex={floatingPaneZ('athlete')}
            floatAnim={floatPaneAnim('athlete')}
            onFloatAnimEnd={() => onFloatPaneAnimEnd('athlete')}
            onToggleMinimize={() => togglePaneMinimize('athlete')}
            onFocus={() => focusPane('athlete')}
            onMove={(x, y) => dragPane('athlete', x, y)}
            onMoveEnd={(x, y) => releasePane('athlete', x, y)}
            onResize={(w, h) => dragResizePane('athlete', w, h)}
            onResizeEnd={(w, h) => releaseResizePane('athlete', w, h)}
          >
            <AthletePane selected={sel} />
          </FloatingPane>
          {/if}

          {#if showFloatingPane('builder')}
          <FloatingPane
            title="Design"
            x={floatingPaneAt('builder').x}
            y={panes.builder.y}
            w={panes.builder.w}
            h={panes.builder.h}
            minimized={false}
            zIndex={floatingPaneZ('builder')}
            floatAnim={floatPaneAnim('builder')}
            onFloatAnimEnd={() => onFloatPaneAnimEnd('builder')}
            onToggleMinimize={() => togglePaneMinimize('builder')}
            onFocus={() => focusPane('builder')}
            onMove={(x, y) => dragPane('builder', x, y)}
            onMoveEnd={(x, y) => releasePane('builder', x, y)}
            onResize={(w, h) => dragResizePane('builder', w, h)}
            onResizeEnd={(w, h) => releaseResizePane('builder', w, h)}
          >
            <BuilderPane selected={sel} {pathDrawing} onTogglePathDraw={togglePathDraw} />
          </FloatingPane>
          {/if}
        </div>
      {/if}

      <RinkContextMenu />
      <ChapterContextMenu />
      <AnnotationContextMenu />
      <RosterSuccessRateMenu />
    </main>
    {#if audioSrc}
      <audio
        bind:this={audioEl}
        src={audioSrc}
        ontimeupdate={onTimeUpdate}
        onloadedmetadata={onAudioLoadedMetadata}
        ondurationchange={onAudioLoadedMetadata}
        onended={() => isPlaying.set(false)}
      ></audio>
    {/if}
  {:else if bootComplete}
    <main
      id="studio-main"
      class="launch-shell studio-root studio-field"
      in:librarySurfaceIn
      out:librarySurfaceOut
    >
      <LibraryScreen
        bind:this={libraryScreen}
        bind:vaultName={libraryVaultName}
        bind:scanSkipped={libraryScanSkipped}
        bind:scanning={libraryScanning}
        bind:loading={libraryLoading}
        onOpenProgram={onLibraryOpenProgram}
        onNewProgram={onNewProgram}
        onOpenEdges={onOpen}
        onContinue={onLibraryContinue}
        onRelocate={onLibraryRelocate}
        onRemoveFromLibrary={onLibraryRemoveFromLibrary}
      />
    </main>
  {/if}
</div>

<style>
  /* Drag affordance. pointer-events:none is load-bearing — a veil that swallows the drop would
     make the whole feature silently do nothing. */
  .drop-veil {
    position: fixed;
    inset: 0;
    z-index: 1300;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    background: var(--surface-ink-muted);
    outline: 2px dashed var(--edge);
    outline-offset: -10px;
  }

  .drop-veil-label {
    margin: 0;
    padding: 10px 14px;
    border-radius: var(--window-radius, 12px);
    background: var(--ice);
    color: var(--ink);
    font-size: var(--type-base);
    box-shadow: var(--shadow-overlay, 0 12px 40px rgba(0, 0, 0, 0.18));
  }

  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
    background: var(--ice);
    color: var(--ink);
  }
  .app.surface-handoff-active {
    overflow: hidden;
  }
  .studio-root,
  .launch-shell {
    will-change: opacity, transform, filter;
  }
  .launch-shell {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  :global(.title-btn) {
    border: none;
    background: none;
    padding: 2px 4px;
    margin: -2px -4px;
    font: inherit;
    color: var(--ink);
    cursor: text;
    border-radius: var(--control-radius);
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  :global(.title-btn:hover) {
    background: var(--hover-accent-row);
  }
  :global(.title-input) {
    flex: 1;
    min-width: 0;
    max-width: min(420px, 100%);
    padding: 3px 6px;
    border: 1px solid var(--border-accent);
    border-radius: var(--control-radius);
    background: var(--surface-input-strong);
    font-size: var(--type-md);
    color: var(--ink);
  }
  :global(.place-hint) {
    color: var(--accent);
    font-weight: 500;
  }
  :global(.place-hint.warn) {
    color: var(--warn);
  }
  :global(.physics-inline.physics-warn) {
    color: var(--warn);
  }
  :global(.physics-inline.physics-block) {
    color: var(--status-block);
    font-weight: 500;
  }
  :global(.physics-inline.physics-info) {
    color: var(--edge);
  }
  :global(.save-hint) {
    color: var(--edge);
    font-weight: 400;
  }
  :global(.save-hint.warn) {
    color: var(--warn);
  }
  :global(.save-hint-btn) {
    border: none;
    background: none;
    padding: 0;
    margin: 0;
    font: inherit;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .studio-root {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .studio-root.tab-blocked {
    pointer-events: none;
    opacity: 0.72;
  }
  .studio.floating {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .snap-guides {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 50;
  }
  .snap-guide {
    position: absolute;
    background: var(--fill-accent-medium);
  }
  .snap-guide.v {
    top: 0;
    bottom: 0;
    width: 1px;
  }
  .snap-guide.h {
    left: 0;
    right: 0;
    height: 1px;
  }
  .studio-root :global(.rink-stack) {
    position: relative;
  }
  .studio-root :global(.rink-origin .sheet),
  .studio-root :global(.rink-origin .map) {
    position: absolute;
    left: 0;
    top: 0;
  }

  .clear-program-discard {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: var(--type-md);
    line-height: 1.4;
    color: var(--ink);
    cursor: pointer;
  }

  .clear-program-discard input {
    margin: 2px 0 0;
    flex-shrink: 0;
  }

  .clear-program-discard-note {
    margin: 8px 0 0;
    font-size: var(--type-sm);
    line-height: 1.4;
    color: var(--warn);
  }
</style>
