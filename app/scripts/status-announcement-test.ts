/** Unit tests for studio status announcement priority (A11Y-005). */

import { studioStatusAnnouncement } from '../src/lib/studio/statusAnnouncement'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const base = {
  placing: false,
  placeLabel: '',
  physicsHint: null,
  pathDrawing: false,
  pathDrawEditing: false,
  pathDrawLabel: '',
  placementMsg: null,
  timelineMsg: null,
  shareMessage: null,
  shareError: null,
  chapterView: null,
  doc: null,
  libraryActive: false,
  tabBlocked: false,
  fileConsentAuthorizing: false,
  durabilityState: 'idle' as const,
  durabilityAtMs: null,
  durabilityHintText: null,
  saveStatus: 'idle' as const,
  saveAt: null,
  saveAtLabel: null,
  packageWarn: null,
  showFsaaNudge: false,
  fsaaNudgeCopy: 'Save program to your file for durability',
  musicWarn: null,
}

assert(studioStatusAnnouncement(base) === 'No program open', 'empty shell')

assert(
  studioStatusAnnouncement({
    ...base,
    placing: true,
    placeLabel: '3Lz',
    physicsHint: { message: 'Tight landing zone', severity: 'warn' },
  }).includes('3Lz') && studioStatusAnnouncement({
    ...base,
    placing: true,
    placeLabel: '3Lz',
    physicsHint: { message: 'Tight landing zone', severity: 'warn' },
  }).includes('Tight landing zone'),
  'placement beats save hints',
)

assert(
  studioStatusAnnouncement({ ...base, doc: {}, placementMsg: 'Placed 3Lz' }) === 'Placed 3Lz',
  'placement message',
)

assert(
  studioStatusAnnouncement({
    ...base,
    doc: {},
    durabilityHintText: 'Saved to your file · 2:30 PM',
    saveStatus: 'saved',
    saveAtLabel: '2:30 PM',
  }) === 'Saved to your file · 2:30 PM',
  'durability hint when doc open',
)

assert(
  studioStatusAnnouncement({
    ...base,
    placing: true,
    placeLabel: '3Lz',
    doc: {},
    durabilityHintText: 'Saved to your file',
  }).startsWith('Drag'),
  'placement mode hides save status',
)

assert(
  studioStatusAnnouncement({ ...base, shareError: 'Export failed' }) === 'Export failed',
  'share error',
)

assert(
  studioStatusAnnouncement({ ...base, doc: {}, libraryActive: false }) === '',
  'idle doc with no hints is silent',
)

console.log('[SUCCESS]: status-announcement-test passed')
