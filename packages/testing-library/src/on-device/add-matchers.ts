import { Assertion, expect } from 'nitro-ui-harness'

import { format } from 'pretty-format'
import type { MatcherContext, MatcherResult } from '../matchers/utils'

type Matcher = (this: MatcherContext, ...args: never[]) => MatcherResult
type HarnessAssertion = {
  check(
    name: string,
    run: (received: unknown, context: { isNot: boolean }) => MatcherResult,
  ): unknown
}

/**
 * Adds matchers to the harness's `expect`. The harness has no
 * `expect.extend()`, so this adds them to its `Assertion` class.
 */
export function addMatchers(matchers: Record<string, unknown>) {
  for (const [name, matcher] of Object.entries(matchers)) {
    Object.defineProperty(Assertion.prototype, name, {
      value(this: HarnessAssertion, ...args: unknown[]) {
        return this.check(name, (received, { isNot }) => {
          const context: MatcherContext = {
            isNot,
            equals,
            utils: { printExpected: format, printReceived: format },
          }
          return (matcher as Matcher).call(context, ...([received, ...args] as never[]))
        })
      },
    })
  }
}

function equals(a: unknown, b: unknown): boolean {
  try {
    expect(a).toEqual(b)
    return true
  } catch {
    return false
  }
}
