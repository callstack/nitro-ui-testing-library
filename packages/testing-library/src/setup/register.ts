import { cleanup } from '../cleanup'
import { matchers } from '../matchers'

export type Runner = {
  afterEach: (fn: () => Promise<void>) => void
  expect: { extend(matchers: Record<string, unknown>): void }
}

let registered = false

export function register({ afterEach, expect }: Runner) {
  if (registered) return
  registered = true
  afterEach(cleanup)
  expect.extend(matchers)
}
