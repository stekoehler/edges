/** Playback control seam — seek / play for Studio and Rinkside surfaces. */

import { get } from 'svelte/store'

import { program } from '../core'
import { currentTime, isPlaying } from './transportStore'

let scrubbing = false
let audioEl: HTMLAudioElement | null = null

export function registerTransportAudioElement(el: HTMLAudioElement | null): void {
  audioEl = el
}

export function isTransportScrubbing(): boolean {
  return scrubbing
}

export function seekTransport(sec: number): number {
  const doc = get(program)
  const max = doc?.music.durationSec ?? sec
  const t = Math.max(0, Math.min(max, sec))
  scrubbing = true
  currentTime.set(t)
  if (audioEl) {
    const audDur = audioEl.duration
    if (Number.isFinite(audDur) && audDur > 0) {
      audioEl.currentTime = Math.min(t, Math.max(0, audDur - 0.001))
    } else {
      audioEl.currentTime = t
    }
  }
  window.setTimeout(() => {
    scrubbing = false
  }, 50)
  return t
}

export function toggleTransportPlayback(): boolean {
  if (!audioEl) return false
  if (get(isPlaying)) {
    audioEl.pause()
    isPlaying.set(false)
    return false
  }
  const t = get(currentTime)
  const audDur = audioEl.duration
  if (Number.isFinite(audDur) && audDur > 0) {
    audioEl.currentTime = Math.min(t, Math.max(0, audDur - 0.001))
  }
  void audioEl.play()
  isPlaying.set(true)
  return true
}

export function pauseTransportPlayback(): void {
  if (!audioEl) {
    isPlaying.set(false)
    return
  }
  audioEl.pause()
  isPlaying.set(false)
}

export function handleTransportTimeUpdate(): void {
  if (!audioEl || !get(isPlaying) || scrubbing) return
  currentTime.set(audioEl.currentTime)
}

export function handleTransportPlaybackEnded(): void {
  isPlaying.set(false)
}
