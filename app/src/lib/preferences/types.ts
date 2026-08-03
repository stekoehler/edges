/** Preference policy metadata — mechanical local vs document vs identity sorting (WP-B). */

export type PreferenceScope = 'coach-local' | 'document' | 'identity'

export type PreferenceSection =
  | 'studio'
  | 'timeline'
  | 'layout'
  | 'appearance'
  | 'athlete'
  | 'glyphs'
  | 'personalization'

export interface PreferenceDef {
  id: string
  scope: PreferenceScope
  section: PreferenceSection
  /** Human label for docs / future settings UI. */
  label: string
}
