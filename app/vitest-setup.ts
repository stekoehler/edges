import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/svelte'

/**
 * Unmount between tests. Without this, every render() in a file stacks into the same
 * document and label/text queries hit duplicates from earlier tests.
 */
afterEach(() => {
  cleanup()
})
