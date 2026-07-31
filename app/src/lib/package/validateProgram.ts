/**
 * Runtime program document validation against choreo.schema.json (warn-and-open).
 *
 * The validator is precompiled at build time (see
 * app/scripts/build-schema-validator.mjs). Compiling with Ajv at runtime calls
 * `new Function`, which the deployed CSP (`script-src 'self'`) rejects — and
 * because that ran at module top level it white-screened the app before first
 * render. The precompiled module needs no eval.
 */

import type { ErrorObject } from 'ajv'

import { validate } from './choreoValidator.generated.js'
import type { ProgramDocument } from '../types'

type CompiledValidator = ((doc: unknown) => boolean) & { errors?: ErrorObject[] | null }

const validateDocument = validate as CompiledValidator

function formatAjvError(err: ErrorObject): string {
  const path = err.instancePath || '/'
  const msg = err.message ?? 'invalid'
  return `Program schema: ${path} ${msg}`
}

/** Non-fatal validation warnings — never blocks load. Identical messages collapsed. */
export function validateProgramDocument(doc: ProgramDocument): string[] {
  // Guarded: schema warnings are advisory, so a validator fault must never
  // propagate into the load path and take the document (or the app) down.
  try {
    const ok = validateDocument(doc)
    if (ok) return []
    const messages = (validateDocument.errors ?? []).map(formatAjvError)
    return [...new Set(messages)]
  } catch (err) {
    console.error('Program schema validation failed to run', err)
    return []
  }
}

/** Merge schema warnings with existing load warnings. */
export function mergeLoadWarnings(existing: string[] | undefined, schemaWarnings: string[]): string[] | undefined {
  const merged = [...(existing ?? []), ...schemaWarnings]
  return merged.length ? merged : undefined
}
