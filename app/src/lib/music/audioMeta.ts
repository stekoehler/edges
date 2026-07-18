const MIME_EXT: Record<string, string> = {
  'audio/wav': '.wav',
  'audio/wave': '.wav',
  'audio/x-wav': '.wav',
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/aac': '.aac',
  'audio/ogg': '.ogg',
}

const EXT_MIME: Record<string, string> = {
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
}

export function mimeFromFilename(name: string): string {
  const lower = name.toLowerCase()
  if (lower.endsWith('.mp3')) return 'audio/mpeg'
  if (lower.endsWith('.m4a')) return 'audio/mp4'
  if (lower.endsWith('.aac')) return 'audio/aac'
  if (lower.endsWith('.ogg')) return 'audio/ogg'
  if (lower.endsWith('.wav')) return 'audio/wav'
  return 'application/octet-stream'
}

export function extensionForMime(mime: string): string {
  return MIME_EXT[mime.toLowerCase()] ?? '.bin'
}

export function normalizeAudioMime(file: File): string {
  if (file.type && file.type !== 'application/octet-stream') return file.type
  return mimeFromFilename(file.name)
}

export function musicAssetPath(mime: string): string {
  return `assets/audio${extensionForMime(mime)}`
}

export function isPlayableAudioMime(mime: string): boolean {
  return mime.startsWith('audio/') || mime in MIME_EXT || mime in EXT_MIME
}

/** Read duration from encoded audio bytes (browser or Node with DOM). */
export async function durationFromAudioBytes(
  bytes: ArrayBuffer,
  mime: string,
): Promise<number> {
  if (typeof document !== 'undefined') {
    const blob = new Blob([bytes], { type: mime })
    const url = URL.createObjectURL(blob)
    try {
      return await durationFromAudioUrl(url)
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  return 0
}

export function durationFromAudioUrl(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = new Audio()
    const cleanup = () => {
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('error', onErr)
    }
    const onMeta = () => {
      cleanup()
      const d = audio.duration
      resolve(Number.isFinite(d) && d > 0 ? d : 0)
    }
    const onErr = () => {
      cleanup()
      reject(new Error('Could not read audio duration'))
    }
    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('error', onErr)
    audio.src = url
  })
}

export async function sha256HexBytes(data: ArrayBuffer | Uint8Array): Promise<string> {
  const buf = data instanceof Uint8Array ? data : new Uint8Array(data)
  const digest = await crypto.subtle.digest('SHA-256', buf)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function audioRefFromDigest(digest: string): string {
  return `sha256:${digest}`
}
