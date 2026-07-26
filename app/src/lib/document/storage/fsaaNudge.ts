/** FSAA informational nudge — non-blocking Chrome/Edge save-to-file hint. */

import type { DurabilityState } from './durability'

export const FSAA_NUDGE_DISMISS_KEY = 'edges.fsaa.nudge.dismissed'

export interface FsaaNudgeInput {
  fsaaAvailable: boolean
  hasFileBinding: boolean
  studioActive: boolean
  durabilityState: DurabilityState
  dismissed: boolean
}

export function shouldShowFsaaNudge(input: FsaaNudgeInput): boolean {
  if (input.dismissed) return false
  if (!input.fsaaAvailable) return false
  if (!input.studioActive) return false
  if (input.hasFileBinding) return false
  return input.durabilityState === 'cache_saved' || input.durabilityState === 'file_unsaved'
}

export function readFsaaNudgeDismissed(): boolean {
  try {
    return localStorage.getItem(FSAA_NUDGE_DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

export function dismissFsaaNudge(): void {
  try {
    localStorage.setItem(FSAA_NUDGE_DISMISS_KEY, '1')
  } catch {
    /* quota */
  }
}

export const FSAA_NUDGE_COPY =
  'Chrome/Edge can save changes directly to a .edges file on your computer.'
