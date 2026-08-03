import {
  DEFAULT_STUDIO_SHORTCUTS,
  captureShortcutCode,
  formatKeyCode,
  isRippleEditActive,
  isTypingTarget,
  matchesNudgePlayheadBackKey,
  matchesNudgePlayheadForwardKey,
  matchesPathDrawKey,
  matchesPlayPauseKey,
  matchesRippleHoldKey,
  matchesTogglePaneLayoutChord,
  nextPaneLayoutMode,
} from '../src/lib/studio/keyboardShortcuts'
import { DEFAULT_STUDIO_CONFIG } from '../src/lib/studio/studioConfig'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(formatKeyCode('KeyR') === 'R', 'KeyR formats to R')
assert(formatKeyCode('Digit3') === '3', 'Digit3 formats to 3')
assert(formatKeyCode('ArrowLeft') === 'Left', 'ArrowLeft formats')

assert(
  isRippleEditActive({ ...DEFAULT_STUDIO_CONFIG, rippleTimelineMoves: false }, true),
  'held enables ripple when pref off',
)
assert(
  isRippleEditActive({ ...DEFAULT_STUDIO_CONFIG, rippleTimelineMoves: true }, false),
  'pref on enables ripple without hold',
)
assert(
  !isRippleEditActive({ ...DEFAULT_STUDIO_CONFIG, rippleTimelineMoves: false }, false),
  'ripple off when pref off and not held',
)

assert(
  matchesRippleHoldKey({ code: 'KeyR', metaKey: false, ctrlKey: false, altKey: false, repeat: false } as KeyboardEvent, 'KeyR'),
  'matches ripple hold key',
)
assert(
  !matchesRippleHoldKey({ code: 'KeyR', metaKey: true, ctrlKey: false, altKey: false, repeat: false } as KeyboardEvent, 'KeyR'),
  'meta blocks ripple hold',
)
// A held, auto-repeating key that ISN'T the configured hold key (e.g. holding Comma to nudge
// the playhead) must never satisfy the hold check — repeat alone doesn't imply "this key".
assert(
  !matchesRippleHoldKey({ code: 'Comma', metaKey: false, ctrlKey: false, altKey: false, repeat: true } as KeyboardEvent, 'KeyR'),
  'repeating an unrelated key does not trigger ripple hold',
)
assert(
  matchesRippleHoldKey({ code: 'KeyR', metaKey: false, ctrlKey: false, altKey: false, repeat: true } as KeyboardEvent, 'KeyR'),
  'repeating the configured hold key still matches',
)

assert(captureShortcutCode({ code: 'KeyT', key: 't', metaKey: false, ctrlKey: false, altKey: false } as KeyboardEvent) === 'KeyT', 'captures letter')
assert(captureShortcutCode({ code: 'KeyT', key: 't', metaKey: true, ctrlKey: false, altKey: false } as KeyboardEvent) === null, 'rejects meta chord')

assert(isTypingTarget({ tagName: 'INPUT' } as HTMLElement), 'input is typing target')
assert(!isTypingTarget({ tagName: 'DIV' } as HTMLElement), 'div is not typing target')

assert(DEFAULT_STUDIO_SHORTCUTS.rippleHoldCode === 'KeyR', 'default ripple hold is R')

assert(nextPaneLayoutMode('docked') === 'floating', 'toggle docked → floating')
assert(nextPaneLayoutMode('floating') === 'docked', 'toggle floating → docked')

assert(
  matchesTogglePaneLayoutChord({ key: 'f', metaKey: true, ctrlKey: false, shiftKey: true, altKey: false } as KeyboardEvent),
  'matches toggle pane layout chord',
)
assert(
  !matchesTogglePaneLayoutChord({ key: 'f', metaKey: true, ctrlKey: false, shiftKey: false, altKey: false } as KeyboardEvent),
  'requires shift for pane layout toggle',
)

assert(matchesPlayPauseKey({ code: 'Space', metaKey: false, ctrlKey: false, altKey: false } as KeyboardEvent), 'space play')
assert(matchesPathDrawKey({ code: 'KeyP', metaKey: false, ctrlKey: false, altKey: false, shiftKey: false } as KeyboardEvent), 'P path draw')
assert(matchesNudgePlayheadBackKey({ code: 'Comma', metaKey: false, ctrlKey: false, altKey: false, shiftKey: false } as KeyboardEvent), 'comma nudge back')
assert(matchesNudgePlayheadForwardKey({ code: 'Period', metaKey: false, ctrlKey: false, altKey: false, shiftKey: false } as KeyboardEvent), 'period nudge forward')

console.log('[SUCCESS]: keyboard-shortcuts-test passed')
