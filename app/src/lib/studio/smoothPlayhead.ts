/** Extrapolate playhead between sparse audio `timeupdate` ticks for smooth rink motion. */

export function extrapolatedPlayheadSec(
  anchorSec: number,
  anchorPerfMs: number,
  nowPerfMs: number,
  durationSec: number,
): number {
  const elapsed = (nowPerfMs - anchorPerfMs) / 1000
  return Math.min(Math.max(0, durationSec), Math.max(0, anchorSec + elapsed))
}
