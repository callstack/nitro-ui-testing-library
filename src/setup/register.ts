import { cleanup } from '../cleanup'

export type Runner = {
  afterEach(fn: () => Promise<void>): void
}

let registered = false

/**
 * Cleans up after each test. Runs once per test file, however many times it's
 * called (e.g. by both a setup entry and an `index` import with runner
 * globals).
 *
 * TODO: also extend `expect` with the matchers once they're ported.
 */
export function register({ afterEach }: Runner) {
  if (registered) return
  registered = true
  afterEach(cleanup)
}
