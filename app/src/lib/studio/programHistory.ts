/** Undo/redo stack for program document mutations. */

import { writable } from 'svelte/store'
import type { ProgramDocument } from '../types'

const MAX = 50

let past: ProgramDocument[] = []
let future: ProgramDocument[] = []

export const canUndo = writable(false)
export const canRedo = writable(false)

function sync() {
  canUndo.set(past.length > 0)
  canRedo.set(future.length > 0)
}

export function resetProgramHistory() {
  past = []
  future = []
  sync()
}

export function pushProgramHistory(doc: ProgramDocument | null) {
  if (!doc) return
  past.push(structuredClone(doc))
  if (past.length > MAX) past.shift()
  future = []
  sync()
}

export function undoProgram(current: ProgramDocument | null): ProgramDocument | null {
  if (!current || past.length === 0) return current
  future.unshift(structuredClone(current))
  const prev = past.pop()!
  sync()
  return prev
}

export function redoProgram(current: ProgramDocument | null): ProgramDocument | null {
  if (!current || future.length === 0) return current
  past.push(structuredClone(current))
  const next = future.shift()!
  sync()
  return next
}
