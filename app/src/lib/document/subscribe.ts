/**
 * Read subscription surface — exposes `program` / `loaded` stores only.
 *
 * Rinkside and read-only surfaces import this module instead of `document/core.ts`
 * so mutation spine APIs (`updateProgram`, `setPackage`, …) are not in the import graph.
 *
 * **CI:** Rinkside may import `document/subscribe`; direct `document/core` imports are forbidden.
 * Store writes (`program.set`, `updateProgram`, …) remain forbidden in Rinkside modules.
 */

export { program, loaded } from './core'
