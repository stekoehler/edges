/** Timeline placement vs path-glide windows and element overlap. */

import { eventEndSec } from './chapters'
import { eventDurationSec } from './durationDefaults'
import { eventsByTime } from './pathDraw'
import { pathConnectorClips, type PathTimelineClip } from './pathTimeline'
import type { ProgramEvent } from '../types'

export const MIN_ELEMENT_GAP_SEC = 0.2
const OVERLAP_EPS = 0.02

export type TimelineTrackId = 'elements' | 'steps' | 'expression'

/** Timeline row an event clip occupies — null when not on a timed event track. */
export function eventTimelineTrack(event: ProgramEvent): TimelineTrackId | null {
  if (event.kind === 'element' && event.element) return 'elements'
  if (['transition', 'step'].includes(event.kind)) return 'steps'
  if (['choreo', 'pose', 'theatrical'].includes(event.kind)) return 'expression'
  return null
}

/** Path-glide windows block jumps/steps only — expression rows are independent. */
function pathPlacementApplies(event: ProgramEvent): boolean {
  const track = eventTimelineTrack(event)
  return track === 'elements' || track === 'steps'
}

export type TimelineIssueCategory = 'overlap' | 'path' | 'gap'

export interface TimelinePlacementIssue {
  severity: 'warning' | 'block'
  category: TimelineIssueCategory
  message: string
}

function eventWindow(event: ProgramEvent): { start: number; end: number } {
  const start = event.time.startSec
  const dur = eventDurationSec(event)
  return { start, end: start + dur }
}

function intervalsOverlap(
  a: { start: number; end: number },
  b: { start: number; end: number },
): boolean {
  return a.start < b.end - OVERLAP_EPS && a.end > b.start + OVERLAP_EPS
}

function eventLabel(event: ProgramEvent | undefined): string {
  if (!event) return 'element'
  return event.element?.code ?? event.label ?? event.id
}

/** Linked turns/moves share the StSq/ChSq container window — not a placement conflict. */
function sharesSequenceShell(self: ProgramEvent, other: ProgramEvent): boolean {
  if (self.stepSequenceRef && other.id === self.stepSequenceRef) return true
  if (self.choreoSequenceRef && other.id === self.choreoSequenceRef) return true
  return false
}

function projectEvent(
  events: ProgramEvent[],
  eventId: string,
  startSec: number,
  durationSec: number,
): ProgramEvent[] {
  return events.map((e) =>
    e.id === eventId ? { ...e, time: { ...e.time, startSec, durationSec } } : e,
  )
}

function sameLaneNeighbor(
  ordered: ProgramEvent[],
  idx: number,
  self: ProgramEvent,
  track: TimelineTrackId,
  direction: -1 | 1,
): ProgramEvent | undefined {
  if (idx < 0) return undefined
  for (let i = idx + direction; i >= 0 && i < ordered.length; i += direction) {
    const other = ordered[i]
    if (sharesSequenceShell(self, other)) continue
    if (eventTimelineTrack(other) === track) return other
  }
  return undefined
}

/** Check a proposed start time for overlap, path-time cuts, and tight glide gaps. */
export function analyzeEventTimelinePlacement(
  events: ProgramEvent[],
  eventId: string,
  proposedStartSec: number,
  durationSec: number,
  speedMps: number,
): TimelinePlacementIssue[] {
  const issues: TimelinePlacementIssue[] = []
  const window = { start: proposedStartSec, end: proposedStartSec + durationSec }
  const projected = projectEvent(events, eventId, proposedStartSec, durationSec)
  const clips = pathConnectorClips(projected, speedMps)
  const ordered = eventsByTime(projected)
  const idx = ordered.findIndex((e) => e.id === eventId)
  const self = projected.find((e) => e.id === eventId)
  if (!self) return issues
  const selfTrack = eventTimelineTrack(self)

  for (const other of projected) {
    if (other.id === eventId) continue
    if (sharesSequenceShell(self, other)) continue
    const otherTrack = eventTimelineTrack(other)
    if (selfTrack && otherTrack && selfTrack !== otherTrack) continue
    const ow = eventWindow(other)
    if (intervalsOverlap(window, ow)) {
      issues.push({
        severity: 'block',
        category: 'overlap',
        message: `Overlaps ${eventLabel(other)} (${ow.start.toFixed(1)}–${ow.end.toFixed(1)}s)`,
      })
    }
  }

  if (pathPlacementApplies(self)) {
    for (const clip of clips) {
      const pathWindow = { start: clip.start, end: clip.start + clip.dur }
      if (!intervalsOverlap(window, pathWindow)) continue

      const from = projected.find((e) => e.id === clip.ownerEventId)
      const to = projected.find((e) => e.id === clip.targetEventId)
      const leg = `${eventLabel(from)} → ${eventLabel(to)}`

      // Destination anchors may be timed anywhere after the prior element — glide clips are
      // physics hints, not a hard floor on when the target turn may start.
      if (clip.targetEventId === eventId) continue

      if (clip.ownerEventId === eventId) {
        issues.push({
          severity: 'warning',
          category: 'path',
          message: `Tight against glide after ${eventLabel(from)} (${pathWindow.start.toFixed(1)}–${pathWindow.end.toFixed(1)}s)`,
        })
        continue
      }

      issues.push({
        severity: 'block',
        category: 'path',
        message: `Cuts into glide ${leg} (${pathWindow.start.toFixed(1)}–${pathWindow.end.toFixed(1)}s)`,
      })
    }
  }

  if (selfTrack && idx >= 0) {
    const prev = sameLaneNeighbor(ordered, idx, self, selfTrack, -1)
    if (prev) {
      const gap = window.start - eventEndSec(prev)
      if (gap < MIN_ELEMENT_GAP_SEC) {
        issues.push({
          severity: 'warning',
          category: 'gap',
          message: `Only ${Math.max(0, gap).toFixed(1)}s after ${eventLabel(prev)}`,
        })
      }
      const leg = clips.find((c) => c.ownerEventId === prev.id && c.targetEventId === eventId)
      if (leg?.metrics && gap + OVERLAP_EPS < leg.metrics.durationSec) {
        issues.push({
          severity: 'warning',
          category: 'gap',
          message: `Glide needs ~${leg.metrics.durationSec.toFixed(1)}s; gap is ${Math.max(0, gap).toFixed(1)}s`,
        })
      }
    }

    const next = sameLaneNeighbor(ordered, idx, self, selfTrack, 1)
    if (next) {
      const gap = next.time.startSec - window.end
      if (gap < MIN_ELEMENT_GAP_SEC) {
        issues.push({
          severity: 'warning',
          category: 'gap',
          message: `Only ${Math.max(0, gap).toFixed(1)}s before ${eventLabel(next)}`,
        })
      }
      const leg = clips.find((c) => c.ownerEventId === eventId && c.targetEventId === next.id)
      if (leg?.metrics && gap + OVERLAP_EPS < leg.metrics.durationSec) {
        issues.push({
          severity: 'warning',
          category: 'gap',
          message: `Glide to ${eventLabel(next)} needs ~${leg.metrics.durationSec.toFixed(1)}s; gap is ${Math.max(0, gap).toFixed(1)}s`,
        })
      }
    }
  }

  return issues
}

/** Path glide needs more clock than the gap allows, or another element cuts into the glide window. */
export function pathClipTimeStressed(events: ProgramEvent[], clip: PathTimelineClip): boolean {
  const neededSec = clip.metrics?.durationSec ?? clip.dur
  if (neededSec <= 1e-6) return false

  if (clip.metrics && clip.dur + OVERLAP_EPS < clip.metrics.durationSec) {
    return true
  }

  const requiredWindow = { start: clip.start, end: clip.start + neededSec }
  const from = events.find((e) => e.id === clip.ownerEventId)
  const to = events.find((e) => e.id === clip.targetEventId)
  const pathTracks = new Set<TimelineTrackId>()
  const fromTrack = from ? eventTimelineTrack(from) : null
  const toTrack = to ? eventTimelineTrack(to) : null
  if (fromTrack) pathTracks.add(fromTrack)
  if (toTrack) pathTracks.add(toTrack)
  if (!pathTracks.size) return false

  for (const other of events) {
    if (other.id === clip.ownerEventId || other.id === clip.targetEventId) continue
    if (from && sharesSequenceShell(from, other)) continue
    if (to && sharesSequenceShell(to, other)) continue
    if (!pathPlacementApplies(other)) continue
    const otherTrack = eventTimelineTrack(other)
    if (!otherTrack || !pathTracks.has(otherTrack)) continue
    if (intervalsOverlap(requiredWindow, eventWindow(other))) {
      return true
    }
  }
  return false
}

export function partitionPlacementIssues(
  issues: TimelinePlacementIssue[],
  blockPathTimeOverlap: boolean,
): { warnings: string[]; blocked: string[] } {
  const warnings: string[] = []
  const blocked: string[] = []
  for (const issue of issues) {
    if (issue.severity === 'warning') {
      warnings.push(issue.message)
      continue
    }
    if (issue.category === 'overlap') {
      blocked.push(issue.message)
      continue
    }
    if (issue.category === 'path') {
      if (blockPathTimeOverlap) blocked.push(issue.message)
      else warnings.push(issue.message)
      continue
    }
    warnings.push(issue.message)
  }
  return { warnings, blocked }
}

export function formatTimelineIssues(messages: string[]): string {
  if (!messages.length) return ''
  if (messages.length === 1) return messages[0]
  return `${messages[0]} (+${messages.length - 1} more)`
}
