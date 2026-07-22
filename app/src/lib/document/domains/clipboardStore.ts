/** Event paste anchor on the rink — clipboard domain grows in Phase 2 step 4. */

import { writable } from 'svelte/store'

import type { Point } from '../../types'

export const pasteRinkAnchor = writable<Point>({ x: 0, y: 0 })
