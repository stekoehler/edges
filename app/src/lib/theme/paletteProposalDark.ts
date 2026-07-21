/** Night (dark-mode) anchor bundles paired with palette proposals. */

import type { ThemeAnchors } from './types'

export interface PaletteProposalDarkBundle {
  /** Matches PaletteProposalTemplate.id */
  proposalId: string
  labelSuffix: string
  anchors: ThemeAnchors
}

/** Hand-tuned dark companions — not auto-inverted from light anchors. */
export const PALETTE_PROPOSAL_DARK: PaletteProposalDarkBundle[] = [
  {
    proposalId: 'glacier',
    labelSuffix: 'night',
    anchors: {
      surface: '#141e28',
      ink: '#e4eef6',
      slate: '#7f92a4',
      elements: '#4a9ed4',
      path: '#18b8a8',
      annotations: '#d86a58',
      tint: '#3a5878',
      chrome: '#2a6a9a',
    },
  },
  {
    proposalId: 'aurora',
    labelSuffix: 'night',
    anchors: {
      surface: '#142428',
      ink: '#e2f0f2',
      slate: '#7a9498',
      elements: '#48a8bc',
      path: '#28b890',
      annotations: '#d86a60',
      tint: '#3a6878',
      chrome: '#268890',
    },
  },
  {
    proposalId: 'dusk-ice',
    labelSuffix: 'night',
    anchors: {
      surface: '#161c28',
      ink: '#e6eaf4',
      slate: '#8490a4',
      elements: '#5a90d0',
      path: '#2aa8b0',
      annotations: '#d86a62',
      tint: '#445878',
      chrome: '#3a5898',
    },
  },
  {
    proposalId: 'sencha',
    labelSuffix: 'night',
    anchors: {
      surface: '#1a1e16',
      ink: '#eceee4',
      slate: '#7a7c6e',
      elements: '#9aaa50',
      path: '#32b898',
      annotations: '#e07848',
      tint: '#5a6248',
      chrome: '#6e8e50',
    },
  },
  {
    proposalId: 'wine',
    labelSuffix: 'night',
    anchors: {
      surface: '#22181c',
      ink: '#f0e8ea',
      slate: '#8a7a80',
      elements: '#c47aa0',
      path: '#42a898',
      annotations: '#e05a68',
      tint: '#6a5060',
      chrome: '#a85a80',
    },
  },
  {
    proposalId: 'nocturne',
    labelSuffix: 'night',
    anchors: {
      surface: '#16182a',
      ink: '#e8eaf4',
      slate: '#7a7e94',
      elements: '#7a80d8',
      path: '#3ab8b4',
      annotations: '#e06a7a',
      tint: '#4a4e78',
      chrome: '#6a6ed0',
    },
  },
]

export function darkBundleForProposal(proposalId: string): PaletteProposalDarkBundle | undefined {
  return PALETTE_PROPOSAL_DARK.find((b) => b.proposalId === proposalId)
}
