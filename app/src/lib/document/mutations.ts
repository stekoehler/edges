/**
 * Document mutation barrel — domain write APIs for Studio (and future Rinkside edit).
 * Components keep importing `$lib/store`; internal code may import here directly.
 */

export {
  addAnnotation,
  deleteAnnotation,
  updateAnnotation,
} from './domains/annotationStore'
export {
  addChapter,
  deleteChapter,
  renameChapter,
  updateChapter,
} from './domains/chapterUiStore'
export {
  copyEvent,
  duplicateEvent,
  pasteEvent,
} from './domains/clipboardStore'
export { pasteRinkAnchor } from './domains/contextMenuStore'
export {
  clearCanvas,
  applyElementCodeSwap,
  clearEventPath,
  clearIce,
  clearProgram,
  deleteEvent,
  finishRinkElementDrag,
  moveEventOnRink,
  moveEventStart,
  moveEventToPlayhead,
  resizeEventTime,
  restorePlanItem,
  updateElement,
  updateEvent,
  updateTurnCode,
} from './domains/eventStore'
export {
  addBezierPathPoint,
  addPathPoint,
  beginPathDrawSession,
    cancelPathDrawSession,
    disarmPathDrawSession,
    draftFreehandStroke,
    draftPathDrawPoint,
    savePathDrawSession,
    tryAutoSavePathDrawSession,
  clearPathDrawDraft,
  undoPathDrawPoint,
  updatePathDrawHandle,
} from './domains/pathDrawStore'
export {
  applyBuilderToSelected,
  armBuilderReplace,
  armPlacement,
  beginPlaceExistingEvent,
  beginPlacementGhost,
  clearBuilderReplace,
  clearPlacement,
  commitPlacementGhost,
  movePlacementGhost,
  placeElementAt,
  reportTimelinePlacementFeedback,
  setBuilderPreview,
} from './domains/placementStore'
export {
  addChoreoMovesToSequence,
  addTurnsToStepSequence,
  compileChoreoSequence,
  compileStepSequence,
  refreshChoreoSequenceContainer,
  refreshStepSequenceContainer,
} from './domains/sequenceCompileStore'
export {
  setProgramSegment,
  setProgramTitle,
  updateProgram,
  updateProgramContext,
} from './core'
