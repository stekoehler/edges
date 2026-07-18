/** Curated theatrical beat intents — coaches can also type a custom token. */

export interface TheatricalIntentOption {
  id: string
  label: string
  focus?: string
}

export const THEATRICAL_INTENT_OPTIONS: TheatricalIntentOption[] = [
  { id: 'pause.suspend', label: 'Pause — held breath', focus: 'inward' },
  { id: 'pause.freeze', label: 'Pause — freeze', focus: 'inward' },
  { id: 'gesture.reach_to_audience', label: 'Gesture — reach to audience', focus: 'audience' },
  { id: 'gesture.reach_upward', label: 'Gesture — reach upward', focus: 'upward' },
  { id: 'gesture.collapse', label: 'Gesture — collapse', focus: 'downstage' },
  { id: 'character.introduce', label: 'Character — introduce', focus: 'audience' },
  { id: 'character.turn_inward', label: 'Character — turn inward', focus: 'inward' },
  { id: 'staging.downstage', label: 'Staging — downstage moment', focus: 'downstage' },
  { id: 'partner.acknowledge', label: 'Partner — acknowledge', focus: 'partner' },
  { id: 'custom.moment', label: 'Custom moment', focus: 'inward' },
]

export const THEATRICAL_FOCUS_OPTIONS = [
  { id: '', label: '—' },
  { id: 'audience', label: 'Audience' },
  { id: 'inward', label: 'Inward' },
  { id: 'upward', label: 'Upward' },
  { id: 'downstage', label: 'Downstage' },
  { id: 'partner', label: 'Partner' },
] as const

export function intentLabel(intentId: string): string {
  return THEATRICAL_INTENT_OPTIONS.find((o) => o.id === intentId)?.label ?? intentId
}
