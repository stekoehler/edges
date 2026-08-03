// Preloaded via NODE_OPTIONS=--import for every vite-node script test (see ci_gate.py's
// run_ts_script_tests). Node has no working localStorage under vite-node — its own built-in is
// either absent or (depending on version) a stub missing methods like removeItem — so every
// localStorage-backed persistence module (preferences/*, athletePrefs.ts, etc.) silently no-ops
// behind its own try/catch instead of loudly failing or actually round-tripping. Reuses
// happy-dom's real Storage implementation (already a devDependency, used for vitest specs)
// rather than hand-rolling one.
import { Window } from 'happy-dom'

if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage) {
  globalThis.localStorage = new Window().localStorage
}
