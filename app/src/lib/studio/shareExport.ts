import { get } from 'svelte/store'
import { loaded, program } from '../document/core'
import { athleteProfile } from '../document/domains/athleteStore'
import { documentStorage } from '../document/storage/browser'
import { createExportDownloadUrl, revokeExportDownloadUrl } from '../package/edges'
import { getLoadedAudioBytes, getLoadedAudioMime } from '../document/domains/musicStore'

export type ShareExportPhase = 'idle' | 'preparing' | 'ready' | 'error'

export function revokeShareDownloadUrl(url: string | null | undefined): void {
  revokeExportDownloadUrl(url)
}

export async function runShareExport(
  includeMusic: boolean,
  includeAthlete = false,
): Promise<{
  downloadUrl: string
  downloadName: string
  kb: string
  mode: string
}> {
  const doc = get(program)
  if (!doc) throw new Error('No program loaded')

  const audioBlob = get(loaded)?.audioBlob
  const audioBytes = includeMusic && audioBlob ? await getLoadedAudioBytes() : undefined
  if (includeMusic && doc.music.audioRef && !audioBytes) {
    throw new Error('No local audio — attach music or turn off Include music')
  }

  const profile = includeAthlete ? get(athleteProfile) : null
  if (includeAthlete && !profile) {
    throw new Error('No athlete profile — open Athlete pane or turn off Include athlete')
  }

  const blob = await documentStorage.prepareProgramExport(doc, {
    embedAudio: includeMusic,
    embedAthlete: includeAthlete,
    athleteProfile: profile,
    dropAthleteLink: !includeAthlete,
    audioBytes,
    audioMime: getLoadedAudioMime(),
    createdBy: get(loaded)?.manifest.createdBy,
  })
  if (!blob.length) throw new Error('Export produced an empty file')

  const downloadName = documentStorage.exportFilename(doc.meta?.title)
  const downloadUrl = createExportDownloadUrl(blob)
  const kb = (blob.length / 1024).toFixed(1)
  const parts: string[] = []
  if (includeMusic) parts.push('music')
  if (includeAthlete) parts.push('athlete')
  const mode = parts.length ? `with ${parts.join(' + ')}` : 'reference'
  return { downloadUrl, downloadName, kb, mode }
}
