import type { TestInstance } from 'test-renderer'

import { pullToRefresh, type PullToRefreshOptions } from './pull-to-refresh'
import { scrollTo, type ScrollToOptions } from './scroll-to'
import { tap } from './tap'
import { type } from './type'

export type { PullToRefreshOptions } from './pull-to-refresh'
export type { ScrollToOptions } from './scroll-to'

type UserEvent = {
  /**
   * Taps `element` once with one finger. It runs the recognizers a real tap
   * would, following NitroUI's rules for which gestures win: a
   * `TapGestureRecognizer` needing one tap and one touch gets `Ended`, and a
   * `LongPressGestureRecognizer` with `minimumPressDuration = 0` (NitroUI's
   * pressable pattern) gets `Began` and then `Ended`. Without gesture
   * relations, the innermost one wins, except that a press begins on touch
   * down, before any tap recognizes.
   *
   * Does nothing when the recognizers are disabled, refuse to begin, lose to
   * another one, or are blocked by `isUserInteractionEnabled={false}`. Throws
   * when `element` and its ancestors have no recognizer a tap could trigger.
   */
  tap: (element: TestInstance) => Promise<void>
  /**
   * Types `text` into a `TextInput` like a user on a keyboard:
   *
   * 1. Focuses the input. A newly focused input puts the caret at the end of
   *    its text; an already focused one keeps its selection.
   * 2. Enters `text` one character at a time, replacing any selected text.
   *    Each edit goes to `onBeforeTextChange`, which can accept, change or
   *    reject it, and accepted edits reach `onTextChanged` and
   *    `onSelectionChanged`.
   *
   * `{Backspace}` deletes, and `{Enter}` adds a newline in multiline inputs
   * (single-line inputs ignore it). The input stays focused afterwards.
   *
   * Does nothing when `isUserInteractionEnabled={false}` blocks touches to the
   * input. Throws for elements that aren't a `TextInput`.
   */
  type: (element: TestInstance, text: string) => Promise<void>
  /** Drags a `List` or `ScrollView` from its current offset to an absolute offset on one axis. */
  scrollTo: (element: TestInstance, options: ScrollToOptions) => Promise<void>
  /**
   * Pulls a vertical `List` down past its top and releases it, like a user.
   * A list that's scrolled down first scrolls back to the top. The pull then
   * overscrolls to `-distance`, the refresh handler runs, and the list springs
   * back to the top.
   */
  pullToRefresh: (element: TestInstance, options?: PullToRefreshOptions) => Promise<void>
}

/**
 * Simulates what a user does on a device. Gestures run the recognizers a real
 * touch would reach. Typing, scrolling and pull-to-refresh simulate native view callbacks.
 */
export const userEvent: UserEvent = {
  tap,
  type,
  scrollTo,
  pullToRefresh,
}
