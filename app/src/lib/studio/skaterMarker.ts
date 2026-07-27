/** Skater live pin on the rink — initial label + SVG geometry. */

/** Filled map pin — Material `location_on` (24×24), tip at bottom center. */
export const SKATER_PIN_VIEW_SIZE = 24
/** Default on-ice pin height (px) before rink marker UI scale — 40% above prior 28px baseline. */
export const SKATER_PIN_DEFAULT_SIZE_PX = 28 * 1.4
export const SKATER_PIN_PATH =
  'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z'
export const SKATER_PIN_TIP = { x: 12, y: 22 }
export const SKATER_PIN_INITIAL_CENTER = { x: 12, y: 9 }

export function skaterDisplayInitial(label: string | undefined | null): string {
  const trimmed = label?.trim()
  if (!trimmed) return '?'
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase()
  }
  return trimmed.slice(0, 1).toUpperCase()
}
