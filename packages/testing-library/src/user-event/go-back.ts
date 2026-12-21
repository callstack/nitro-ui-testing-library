import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import type { StackBackEvents } from '../helpers/fake-navigation-hybrids'
import { getNavigatorScreens, isOnFocusedScreen } from '../helpers/focused-screen'
import { HOST_NAVIGATION_STACK } from '../helpers/host-components'
import { getRenderResult } from '../screen'

/**
 * Goes back like a user with the native back button or swipe: pops the top
 * screen of the innermost stack on the focused path that has more than one
 * screen. A nested stack with a single screen can't go back, so the stack
 * around it does.
 *
 * The pop goes through the navigator's native back listener, so React
 * Navigation's `beforeRemove` still applies: when the app prevents it, the
 * screen stays. Throws when no stack on the focused path can go back, or when
 * stacks that can go back sit side by side instead of inside one another.
 */
export async function goBack(): Promise<void> {
  const stack = findStackToPop()
  await act(() => getStackBackEvents(stack).testOnly_emitPop(1))
}

function findStackToPop(): TestInstance {
  const container = getRenderResult()?.container
  const allStacks = container?.queryAll((node) => node.type === HOST_NAVIGATION_STACK) ?? []
  if (allStacks.length === 0) {
    throw new Error('goBack() found no stack navigator in the rendered app.')
  }

  const stacks = allStacks.filter(isOnFocusedScreen)
  if (stacks.length === 0) {
    throw new Error(
      "goBack() found no stack navigator on the focused screens: every stack is on a screen that isn't focused.",
    )
  }

  const candidates = stacks
    .filter((stack) => getNavigatorScreens(stack).length > 1)
    .sort((a, b) => getDepth(b) - getDepth(a))
  const stack = candidates[0]
  if (stack === undefined) {
    throw new Error(
      'goBack() found no stack with a screen to go back to: ' +
        'every stack on the focused screen has a single screen.',
    )
  }

  // Stacks that can go back must sit on one path, each inside the next.
  // Side by side, there's no telling which one the user means.
  if (!candidates.every((other) => other === stack || isAncestor(other, stack))) {
    throw new Error(
      'goBack() found several stacks with a screen to go back to that are not nested in one another, ' +
        'so it cannot tell which one to pop.',
    )
  }

  return stack
}

function getStackBackEvents(stack: TestInstance): StackBackEvents {
  const fake: Partial<StackBackEvents> | null | undefined = stack.props.stack
  if (fake?.testOnly_emitPop === undefined) {
    throw new Error('goBack() could not find the native NavigationStack.')
  }

  return fake as StackBackEvents
}

function isAncestor(ancestor: TestInstance, element: TestInstance): boolean {
  for (let node = element.parent; node != null; node = node.parent) {
    if (node === ancestor) return true
  }

  return false
}

function getDepth(element: TestInstance): number {
  let depth = 0
  for (let node = element.parent; node != null; node = node.parent) depth++
  return depth
}
