/** Spin feature detection for compliance overlays (spin.noFeatures). */

import { parseSpinCode } from '../rosterIntel'

/**
 * True when the spin code uses flying entry, change of foot, or a combination spin type.
 * Level suffix alone (e.g. LSp4) is not treated as a feature for this constraint.
 */
export function spinCodeHasFeatures(code: string): boolean {
  const parsed = parseSpinCode(code)
  if (!parsed) return false
  return parsed.flyIn || parsed.changeFoot || parsed.type === 'CoSp'
}
