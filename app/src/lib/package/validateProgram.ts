/**
 * Runtime program document validation against choreo.schema.json (warn-and-open).
 */

import Ajv2020 from 'ajv/dist/2020.js'
import type { ErrorObject } from 'ajv'
import addFormats from 'ajv-formats'

import choreoSchema from '@data/schema/choreo.schema.json'
import type { ProgramDocument } from '../types'

const ajv = new Ajv2020({ allErrors: true, strict: false })
addFormats(ajv)

const validate = ajv.compile(choreoSchema)

function formatAjvError(err: ErrorObject): string {
  const path = err.instancePath || '/'
  const msg = err.message ?? 'invalid'
  return `Program schema: ${path} ${msg}`
}

/** Non-fatal validation warnings — never blocks load. Identical messages collapsed. */
export function validateProgramDocument(doc: ProgramDocument): string[] {
  const ok = validate(doc)
  if (ok) return []
  const messages = (validate.errors ?? []).map(formatAjvError)
  return [...new Set(messages)]
}

/** Merge schema warnings with existing load warnings. */
export function mergeLoadWarnings(existing: string[] | undefined, schemaWarnings: string[]): string[] | undefined {
  const merged = [...(existing ?? []), ...schemaWarnings]
  return merged.length ? merged : undefined
}
