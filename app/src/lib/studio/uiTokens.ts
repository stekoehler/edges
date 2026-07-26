/**
 * Reference bridge — lane colors from generated/theme.ts via colors.ts re-export.
 */

import { TRACK_LANES } from './colors'

/** CSS custom property names for timeline lanes (values synced with TRACK_LANES.color). */
export const TRACK_LANE_CSS_VARS = {
  ruler: '--track-ruler',
  elements: '--track-elements',
  steps: '--track-steps',
  music: '--track-music',
  notes: '--track-notes',
  expression: '--track-expression',
  chapters: '--track-chapters',
} as const

/** Lane hex colors — single source for TS consumers; must match app.css --track-* */
export const TRACK_LANE_COLORS = Object.fromEntries(
  Object.entries(TRACK_LANES).map(([id, lane]) => [id, lane.color]),
) as Record<keyof typeof TRACK_LANES, string>

export const CONTROL_HEIGHT = {
  input: 'var(--control-height-input)',
  button: 'var(--control-height-button)',
  chip: 'var(--control-height-chip)',
  switch: 'var(--control-height-switch)',
  compact: 'var(--control-height-compact)',
} as const

export const TYPE = {
  '2xs': 'var(--type-2xs)',
  micro: 'var(--type-micro)',
  caption: 'var(--type-caption)',
  sm: 'var(--type-sm)',
  md: 'var(--type-md)',
  mdPlus: 'var(--type-md-plus)',
  base: 'var(--type-base)',
  lg: 'var(--type-lg)',
  xl: 'var(--type-xl)',
  display: 'var(--type-display)',
} as const

export const TIMELINE_LANE = {
  compact: 'var(--timeline-lane-compact)',
  standard: 'var(--timeline-lane-standard)',
  tall: 'var(--timeline-lane-tall)',
} as const

export const CONTROL_SWITCH = {
  width: 'var(--control-width-switch)',
  knob: 'var(--control-switch-knob)',
} as const

export const SPACING = {
  1: 'var(--space-1)',
  2: 'var(--space-2)',
  3: 'var(--space-3)',
  4: 'var(--space-4)',
} as const
