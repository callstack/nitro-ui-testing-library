// Adapted from React Native Testing Library's matchers. Only the ones NitroUI
// can support are here: the rest need accessibility props NitroUI doesn't have.
import type { TestInstance } from 'test-renderer'

import { formatJson } from '../helpers/format'
import { HOST_TEXT_INPUT } from '../helpers/host-components'
import { getTextInputValue } from '../helpers/mock-text-input-ref'
import { getTextContent } from '../helpers/text-content'
import { matches, type TextMatch, type TextMatchOptions } from '../matches'
import { getRenderResult } from '../screen'

/**
 * The parts of a matcher's `this` used here. Jest, Vitest and Bun all provide
 * them, so no runner's types are needed.
 */
type MatcherContext = {
  isNot: boolean
  equals(a: unknown, b: unknown): boolean
  utils: {
    printExpected(value: unknown): string
    printReceived(value: unknown): string
  }
}

type MatcherResult = { pass: boolean; message: () => string }

/**
 * The first line of a failure message, e.g. `expect(element).not.toHaveProp(name)`.
 * Written by hand: `utils.matcherHint` takes different arguments on each runner.
 */
function hint(context: MatcherContext, matcher: string, args = '', received = 'element') {
  return `expect(${received})${context.isNot ? '.not' : ''}.${matcher}(${args})`
}

function isTestInstance(value: unknown): value is TestInstance {
  return (
    value != null &&
    typeof value === 'object' &&
    'type' in value &&
    'props' in value &&
    'children' in value &&
    'queryAll' in value
  )
}

function checkTestInstance(context: MatcherContext, matcher: string, received: unknown) {
  if (!isTestInstance(received)) {
    throw new Error(
      `${hint(context, matcher)}\n\n` +
        'received value must be an element returned by a query.\n' +
        `Received: ${context.utils.printReceived(received)}`,
    )
  }
}

function printElement(element: TestInstance | null) {
  if (element == null) return 'null'
  const json = element.toJSON()
  return json == null ? 'null' : formatJson(json)
}

function expectedReceived(
  context: MatcherContext,
  description: string,
  expected: unknown,
  received: unknown,
) {
  return (
    `Expected element ${context.isNot ? 'not ' : ''}to ${description}:\n` +
    `  ${context.utils.printExpected(expected)}\n` +
    `Received:\n  ${context.utils.printReceived(received)}`
  )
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

/** Picks the entries of `actual` that `expected` checks, for failure messages. */
function pick(actual: unknown, expected: Record<string, unknown>) {
  if (actual == null || typeof actual !== 'object') return actual
  const picked: Record<string, unknown> = {}
  for (const key of Object.keys(expected)) {
    if (key in actual) picked[key] = (actual as Record<string, unknown>)[key]
  }
  return picked
}

function matchesSubset(
  context: MatcherContext,
  actual: unknown,
  expected: Record<string, unknown>,
): boolean {
  const record = actual != null && typeof actual === 'object' ? actual : {}
  return Object.entries(expected).every(([key, value]) =>
    context.equals((record as Record<string, unknown>)[key], value),
  )
}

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

/** Passes when the element has no children, including text. */
export function toBeEmptyElement(this: MatcherContext, element: TestInstance): MatcherResult {
  checkTestInstance(this, 'toBeEmptyElement', element)
  const pass = element.children.length === 0

  return {
    pass,
    message: () =>
      `${hint(this, 'toBeEmptyElement')}\n\n` +
      (pass
        ? 'Expected element not to be empty'
        : `Expected element to be empty, received:\n\n${printElement(element)}`),
  }
}

/** Passes when `element` is a descendant of `container`. */
export function toContainElement(
  this: MatcherContext,
  container: TestInstance,
  element: TestInstance | null,
): MatcherResult {
  checkTestInstance(this, 'toContainElement', container)
  if (element !== null) checkTestInstance(this, 'toContainElement', element)

  const pass = element != null && container.queryAll((node) => node === element).length > 0

  return {
    pass,
    message: () =>
      `${hint(this, 'toContainElement', 'element', 'container')}\n\n` +
      `${printElement(container)}\n\n${pass ? 'contains' : 'does not contain'}:\n\n` +
      printElement(element),
  }
}

/** Passes when the element's text matches, exactly unless `exact: false`. */
export function toHaveTextContent(
  this: MatcherContext,
  element: TestInstance,
  expected: TextMatch,
  options?: TextMatchOptions,
): MatcherResult {
  checkTestInstance(this, 'toHaveTextContent', element)
  const text = getTextContent(element)

  return {
    pass: matches(expected, text, options),
    message: () =>
      `${hint(this, 'toHaveTextContent', 'expected')}\n\n` +
      expectedReceived(this, 'have text content', expected, text),
  }
}

/** Passes when a `TextInput`'s current text matches. See `getByDisplayValue`. */
export function toHaveDisplayValue(
  this: MatcherContext,
  element: TestInstance,
  expected: TextMatch,
  options?: TextMatchOptions,
): MatcherResult {
  checkTestInstance(this, 'toHaveDisplayValue', element)
  if (element.type !== HOST_TEXT_INPUT) {
    throw new Error(
      `${hint(this, 'toHaveDisplayValue', 'expected')}\n\n` +
        `toHaveDisplayValue() works only with TextInput elements, got: ${element.type}`,
    )
  }
  const value = getTextInputValue(element)

  return {
    pass: matches(expected, value, options),
    message: () =>
      `${hint(this, 'toHaveDisplayValue', 'expected')}\n\n` +
      expectedReceived(this, 'have display value', expected, value),
  }
}

/** Passes when the element has the `name` prop, equal to `value` if given. */
export function toHaveProp(
  this: MatcherContext,
  element: TestInstance,
  name: string,
  value?: unknown,
): MatcherResult {
  checkTestInstance(this, 'toHaveProp', element)
  const hasValue = value !== undefined
  const hasProp = name in element.props
  const actual = element.props[name]
  const pass = hasValue ? hasProp && this.equals(actual, value) : hasProp

  return {
    pass,
    message: () =>
      `${hint(this, 'toHaveProp', hasValue ? 'name, value' : 'name')}\n\n` +
      expectedReceived(
        this,
        'have prop',
        hasValue ? { [name]: value } : name,
        hasProp ? { [name]: actual } : undefined,
      ),
  }
}

/** Passes when the element's NitroUI `style` prop has the given entries. */
export function toHaveStyle(
  this: MatcherContext,
  element: TestInstance,
  style: Record<string, unknown>,
): MatcherResult {
  checkTestInstance(this, 'toHaveStyle', element)
  const actual = element.props.style

  return {
    pass: matchesSubset(this, actual, style),
    message: () =>
      `${hint(this, 'toHaveStyle', 'style')}\n\n` +
      expectedReceived(this, 'have style', style, pick(actual, style)),
  }
}

/** Passes when the element's NitroUI `layout` prop has the given entries. */
export function toHaveLayout(
  this: MatcherContext,
  element: TestInstance,
  layout: Record<string, unknown>,
): MatcherResult {
  checkTestInstance(this, 'toHaveLayout', element)
  const actual = element.props.layout

  return {
    pass: matchesSubset(this, actual, layout),
    message: () =>
      `${hint(this, 'toHaveLayout', 'layout')}\n\n` +
      expectedReceived(this, 'have layout', layout, pick(actual, layout)),
  }
}

export const matchers = {
  toBeOnTheScreen,
  toBeEmptyElement,
  toContainElement,
  toHaveTextContent,
  toHaveDisplayValue,
  toHaveProp,
  toHaveStyle,
  toHaveLayout,
}
