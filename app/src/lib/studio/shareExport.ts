import { get } from 'svelte/store'
import { getLoadedAudioBytes, getLoadedAudioMime, loaded, program } from '../store'
import {
  createExportDownloadUrl,
  exportFilename,
  prepareProgramExport,
  revokeExportDownloadUrl,
} from '../package/edges'

export type ShareExportPhase = 'idle' | 'preparing' | 'ready' | 'error'

export function revokeShareDownloadUrl(url: string | null | undefined): void {
  revokeExportDownloadUrl(url)
}

export async function runShareExport(includeMusic: boolean): Promise<{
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

  const blob = await prepareProgramExport(doc, {
    embedAudio: includeMusic,
    audioBytes,
    audioMime: getLoadedAudioMime(),
  })
  if (!blob.length) throw new Error('Export produced an empty file')

  const downloadName = exportFilename(doc.meta?.title)
  const downloadUrl = createExportDownloadUrl(blob)
  const kb = (blob.length / 1024).toFixed(1)
  const mode = includeMusic ? 'with music' : 'reference'
  return { downloadUrl, downloadName, kb, mode }
}
