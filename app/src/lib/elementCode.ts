/** Modular ISU element code assembly for the Design tab builder. */

export type JumpType = 'A' | 'T' | 'S' | 'Lo' | 'F' | 'Lz' | 'Eu'
export type SpinType = 'USp' | 'LSp' | 'CSp' | 'SSp' | 'CoSp'
export type SpinLevel = '0' | 'B' | '1' | '2' | '3' | '4'
export type StepSeqType = 'StSq' | 'ChSq' | 'Cho'
export type StepLevel = '1' | '2' | '3' | '4'
export type StepKind = 'sequence' | 'turn'

export interface JumpSegment {
  rotations?: number
  type?: JumpType
}

export interface SpinBuild {
  type?: SpinType
  level?: SpinLevel
  flyIn?: boolean
  changeFoot?: boolean
}

export interface StepBuild {
  kind: StepKind
  seqType?: StepSeqType
  level?: StepLevel
  turn?: string
}

export const TURN_CODES = [
  'Br',
  'Ro',
  'Ch',
  'Tw',
  'Lo',
  'FI',
  'BI',
  'RFI',
  'RBI',
  'LFI',
  'LBI',
] as const

export const STEP_SEQ_TYPES: { id: StepSeqType; label: string }[] = [
  { id: 'StSq', label: 'Step seq' },
  { id: 'ChSq', label: 'Choreo seq' },
  { id: 'Cho', label: 'Choreo' },
]

export function buildJumpFromSegments(segments: JumpSegment[]): string {
  return segments
    .filter((s) => s.type != null && s.rotations != null)
    .map((s) => `${s.rotations}${s.type}`)
    .join('+')
}

export function segmentsComplete(segments: JumpSegment[]): boolean {
  if (segments.length === 0) return false
  return segments.every(
    (s) =>
      s.type != null &&
      s.rotations != null &&
      s.rotations >= 0 &&
      s.rotations <= 4,
  )
}

export function buildSpinCode(parts: SpinBuild): string {
  if (!parts.type || !parts.level) return ''
  const prefix = `${parts.flyIn ? 'F' : ''}${parts.changeFoot ? 'C' : ''}`
  return `${prefix}${parts.type}${parts.level}`
}

export function spinBuildComplete(parts: SpinBuild): boolean {
  return Boolean(parts.type && parts.level)
}

export function buildStepCode(parts: StepBuild): string {
  if (parts.kind === 'sequence') {
    if (!parts.seqType || !parts.level) return ''
    return `${parts.seqType}${parts.level}`
  }
  return parts.turn ?? ''
}

export function stepBuildComplete(parts: StepBuild): boolean {
  if (parts.kind === 'sequence') return Boolean(parts.seqType && parts.level)
  return Boolean(parts.turn)
}

export function clampRotations(n: number): number | undefined {
  if (!Number.isFinite(n)) return undefined
  const r = Math.round(n)
  if (r < 0 || r > 4) return undefined
  return r
}
