/** Music block types — aligned with choreo.schema.json music.* */

export interface BeatMapEntry {
  atSec: number
  bpm: number
  beatsPerBar?: number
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
