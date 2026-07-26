/** Coach-local library UI prefs (not in .edges). */

const VAULT_PROMPT_KEY = 'edges.library.vaultPromptDismissed.v1'

export function wasVaultPromptDismissed(): boolean {
  try {
    return localStorage.getItem(VAULT_PROMPT_KEY) === '1'
  } catch {
    return false
  }
}

export function dismissVaultPrompt(): void {
  try {
    localStorage.setItem(VAULT_PROMPT_KEY, '1')
  } catch {
    /* best-effort */
  }
}
