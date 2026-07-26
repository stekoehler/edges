/** Turn/step display helpers — catalogue names and detail tooltips. */

import { detailOptionTooltip } from '../src/lib/studio/turnDisplay'
import type { TurnOption } from '../src/lib/elementCode'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const rocker: TurnOption = {
  code: 'Ro',
  name: 'Rocker',
  family: 'turn',
  difficult: true,
  notes: 'One foot, TWO lobes. Entry & exit edge SAME (O->O or I->I).',
}

const mohawk: TurnOption = {
  code: 'Mo',
  name: 'Mohawk',
  family: 'step',
  difficult: false,
  notes: 'Two-foot, change of foot & direction, edge character maintained.',
}

const rockerTip = detailOptionTooltip(rocker)
assert(rockerTip.startsWith('Rocker — '), 'turn tooltip leads with name')
assert(rockerTip.includes('TWO lobes'), 'turn tooltip includes catalogue notes')
assert(rockerTip.includes('counts toward StSq level'), 'difficult suffix on turn tooltip')

const mohawkTip = detailOptionTooltip(mohawk)
assert(mohawkTip.startsWith('Mohawk — '), 'step tooltip leads with name')
assert(mohawkTip.includes('Two-foot'), 'step tooltip includes catalogue notes')
assert(!mohawkTip.includes('counts toward StSq level'), 'non-difficult step has no level suffix')

console.log('[SUCCESS]: turn-display-test passed')
