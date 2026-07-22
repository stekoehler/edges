/** Transport playhead — expanded in Phase 2 step 5 (music + transport domain). */

import { writable } from 'svelte/store'

export const currentTime = writable(0)
