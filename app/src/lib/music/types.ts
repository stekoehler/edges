/** Music block types — aligned with choreo.schema.json music.* */

export interface BeatMapEntry {
  atSec: number
  bpm: number
  beatsPerBar?: number
  /** Wall-clock second of musical beat 0 — first segment only (assist / coach truth). */
  beatOffsetSec?: number
}

export interface MusicPhrase {
  id: string
  label?: string
  startSec: number
}

export interface MusicBlock {
  audioRef?: string
  durationSec: number
  sourceLabel?: string
  beatMap?: BeatMapEntry[]
  phrases?: MusicPhrase[]
}
