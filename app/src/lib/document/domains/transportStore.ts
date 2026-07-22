/** Playback transport — playhead position and playing state. */

import { writable } from 'svelte/store'

import { registerPackageLoadEffect } from '../core'

export const currentTime = writable(0)

export const isPlaying = writable(false)

registerPackageLoadEffect(() => {
  currentTime.set(0)
  isPlaying.set(false)
})
