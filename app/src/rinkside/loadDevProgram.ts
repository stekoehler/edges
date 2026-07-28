/** @commercial Rinkside surface — see app/rinkside/README.md */

import { get } from 'svelte/store'

import { openEdgesFile, openSampleProgram } from '../lib/document/lifecycle'
import { program } from '../lib/document/subscribe'
import { noteRinksideProgramOpened, persistRinksideSessionNow } from './rinksideSession'

async function finalizeProgramOpen(): Promise<void> {
  const doc = get(program)
  if (!doc?.documentId) return
  noteRinksideProgramOpened(doc.documentId)
  await persistRinksideSessionNow()
}

export async function loadSampleProgram(): Promise<void> {
  await openSampleProgram()
  await finalizeProgramOpen()
}

export async function loadEdgesFile(file: File): Promise<void> {
  await openEdgesFile(file)
  await finalizeProgramOpen()
}
