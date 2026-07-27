/** Pane border rendering strategies — solid material chrome vs glass frost (Studio panes). */

import type { Material, PaneBorderKind } from './material'

export interface PaneStrategy {
  id: PaneBorderKind
  /** Apply pane shell token overrides after base material pipeline values. */
  applyPaneShellTokens(tokens: Record<string, string>): void
}

const solidStrategy: PaneStrategy = {
  id: 'solid',
  applyPaneShellTokens() {
    /* Base pipeline tokens — current Studio pane chrome. */
  },
}

const glassStrategy: PaneStrategy = {
  id: 'glass',
  applyPaneShellTokens(tokens) {
    tokens['--material-pane-bg'] = 'var(--surface-glass-faint)'
    tokens['--material-pane-header-bg'] = 'var(--surface-glass-faint)'
    tokens['--material-pane-border'] = 'var(--material-list-border)'
    tokens['--material-pane-highlight'] = 'var(--material-list-highlight)'
    tokens['--material-pane-shadow'] = 'none'
  },
}

export const PANE_STRATEGIES: Record<PaneBorderKind, PaneStrategy> = {
  solid: solidStrategy,
  glass: glassStrategy,
}

export function paneStrategyFor(material: Material): PaneStrategy {
  return PANE_STRATEGIES[material.pane.kind] ?? solidStrategy
}
