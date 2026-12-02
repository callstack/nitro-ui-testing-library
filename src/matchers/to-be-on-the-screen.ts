import type { TestInstance } from 'test-renderer'

import { getRenderResult } from '../screen'
import {
  checkTestInstance,
  hint,
  printElement,
  type MatcherContext,
  type MatcherResult,
} from './utils'

/** Passes when the element is part of the latest rendered tree. */
export function toBeOnTheScreen(this: MatcherContext, element: TestInstance | null): MatcherResult {
  if (element !== null || !this.isNot) checkTestInstance(this, 'toBeOnTheScreen', element)

  const container = getScreenContainer()
  const pass = element != null && container != null && getRoot(element) === container

  return {
    pass,
    message: () =>
      `${hint(this, 'toBeOnTheScreen')}\n\n` +
      (pass
        ? `expected element not to be on the screen, but found:\n\n${printElement(element)}`
        : 'element could not be found on the screen'),
  }
}

function getRoot(element: TestInstance): TestInstance {
  let root = element
  while (root.parent) root = root.parent
  return root
}

/** The latest render's container, or `null` if it was unmounted. */
function getScreenContainer(): TestInstance | null {
  try {
    return getRenderResult()?.container ?? null
  } catch {
    return null
  }
}
