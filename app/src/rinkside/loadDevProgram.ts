/** @commercial Rinkside surface — see app/rinkside/README.md */

import { openEdgesFile, openSampleProgram } from '../lib/document/lifecycle'

export async function loadSampleProgram(): Promise<void> {
  await openSampleProgram()
}

export async function loadEdgesFile(file: File): Promise<void> {
  await openEdgesFile(file)
}
