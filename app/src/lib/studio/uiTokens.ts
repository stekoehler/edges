/**
 * UI token reference — canonical values live in app.css; runtime lane colors in colors.ts.
 * Batch 2+ components should use var(--*) / these exports instead of literals.
 */

import { TRACK_LANES } from './colors'

/** CSS custom property names for timeline lanes (values synced with TRACK_LANES.color). */
export const TRACK_LANE_CSS_VARS = {
  ruler: '--track-ruler',
  elements: '--track-elements',
  steps: '--track-steps',
  music: '--track-music',
  expression: '--track-expression',
  theatrical: '--track-theatrical',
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
