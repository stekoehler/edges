// Preloaded via NODE_OPTIONS=--import for every vite-node script test (see ci_gate.py's
// run_ts_script_tests) and for vitest specs. Node has no built-in IndexedDB, and happy-dom
// (already used for vitest specs) doesn't implement it either — so recoveryCache.ts's entire
// workspace/version/audio IndexedDB layer has never been exercised against real persistence in
// CI; its own openDb() calls silently throw and every caller swallows the rejection. Same blind
// spot as the localStorage gap this polyfill's sibling closes, one layer down.
import 'fake-indexeddb/auto'
