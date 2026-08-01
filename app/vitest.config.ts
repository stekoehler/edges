import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'

/**
 * Vitest — component/DOM tests only.
 *
 * Specs are `*.spec.ts`. The legacy `scripts/*-test.ts` suite is a separate,
 * assert-by-throwing style run through vite-node by `scripts/ci_gate.py`; the
 * `include` below deliberately does not match it.
 *
 * Inherits plugins and the `@data` alias from vite.config.ts. `resolve.conditions`
 * forces Svelte's browser build so components mount instead of server-rendering.
 */
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'happy-dom',
      include: ['src/**/*.spec.ts', 'rinkside/**/*.spec.ts'],
      setupFiles: ['./vitest-setup.ts'],
      restoreMocks: true,
    },
    resolve: {
      conditions: ['browser'],
    },
  }),
)
