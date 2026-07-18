/** Tabular transport timecode — minutes, seconds, one decimal. */
export function formatTransportTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  const d = Math.floor((sec % 1) * 10)
  return `${m}:${s.toString().padStart(2, '0')}.${d}`
}
