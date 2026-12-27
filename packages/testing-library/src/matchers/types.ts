import type { TextMatch, TextMatchOptions } from '../matches'
import type { TestInstance } from 'test-renderer'

/** The matchers this library adds to `expect`. */
export interface NitroUIMatchers<R> {
  /**
   * Passes when the element is part of the view tree of the latest render. RNTL
   * calls this `toBeOnTheScreen`, but an element in the view tree may still be
   * off screen, e.g. on a navigation screen that isn't focused.
   */
  toBeInTheViewTree(): R
  /** Passes when the element has no children, including text. */
  toBeEmptyElement(): R
  /** Passes when `element` is a descendant of the element passed to `expect()`. */
  toContainElement(element: TestInstance | null): R
  /**
   * Passes when the element's text matches. A string must match the whole text, unless
   * `exact: false`. Regular expressions ignore `exact`.
   */
  toHaveTextContent(expected: TextMatch, options?: TextMatchOptions): R
  /** Passes when a `TextInput`'s current text matches. See `getByDisplayValue`. */
  toHaveDisplayValue(expected: TextMatch, options?: TextMatchOptions): R
  /**
   * Passes when the element has the `name` prop, equal to `value` if given. An `undefined`
   * `value` counts as not given, so it checks only that the prop exists.
   */
  toHaveProp(name: string, value?: unknown): R
  /** Passes when the element's NitroUI `style` prop has the given entries. */
  toHaveStyle(style: Record<string, unknown>): R
  /** Passes when the element's NitroUI `layout` prop has the given entries. */
  toHaveLayout(layout: Record<string, unknown>): R
}

declare global {
  namespace jest {
    interface Matchers<R> extends NitroUIMatchers<R> {}
  }
}
