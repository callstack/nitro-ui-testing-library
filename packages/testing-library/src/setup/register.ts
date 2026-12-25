import { cleanup } from '../cleanup'
import { matchers } from '../matchers'

export type Runner = {
  afterEach: (fn: () => Promise<void>) => void
  expect: { extend(matchers: Record<string, unknown>): void }
}

let registered = false

/**
 * Cleans up after each test and adds the matchers to `expect`. Runs once per
 * test file, however many times it's called (e.g. by both a setup entry and an
 * `index` import with runner globals).
 */
export function register({ afterEach, expect }: Runner) {
  if (registered) return
  registered = true
  afterEach(cleanup)
  expect.extend(matchers)
}
