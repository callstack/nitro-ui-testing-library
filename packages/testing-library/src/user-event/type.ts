import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import { HOST_TEXT_INPUT } from '../helpers/host-components'
import { getMockTextInputRef, type MockTextInputRef } from '../helpers/mock-text-input-ref'
import { checkOnFocusedScreen, isTouchBlocked } from './hit-test'

type Edit = { proposedText: string; caret: number }

const SPECIAL_KEYS = /(\{Backspace\}|\{Enter\})/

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
 * input. Throws for elements that aren't a `TextInput`, and for inputs on a
 * screen that isn't focused.
 */
export async function type(element: TestInstance, text: string): Promise<void> {
  const input = getTextInput(element)
  checkOnFocusedScreen(element, 'type()')
  if (isTouchBlocked(element)) return

  await act(() => void input.focus())

  for (const key of splitKeys(text)) {
    const edit = getEdit(input, key)
    if (edit == null) continue
    await act(() => void input.testOnly_edit(edit.proposedText, edit.caret))
  }
}

function getTextInput(element: TestInstance): MockTextInputRef {
  if (element?.type !== HOST_TEXT_INPUT) {
    throw new Error(
      `type() works only with TextInput elements, got: ${element?.type ?? String(element)}`,
    )
  }

  const input = getMockTextInputRef(element)
  if (input == null) {
    throw new Error('type() could not find the native TextInput. Is it still mounted?')
  }

  return input
}

/** Splits text into keys: characters (whole emoji included) and special keys. */
function splitKeys(text: string): string[] {
  return text
    .split(SPECIAL_KEYS)
    .flatMap((part) => (SPECIAL_KEYS.test(part) ? [part] : Array.from(part)))
}

/** The edit `key` makes at the current selection, or `null` if it changes nothing. */
function getEdit(input: MockTextInputRef, key: string): Edit | null {
  const { text } = input
  const selection = input.selectedTextRange ?? { start: text.length, end: text.length }
  let { start } = selection
  const { end } = selection

  if (key === '{Backspace}') {
    if (start === end) {
      if (start === 0) return null
      // Delete a whole surrogate pair, e.g. an emoji.
      const isLowSurrogate = /[\uDC00-\uDFFF]/.test(text[start - 1]!)
      start -= isLowSurrogate && start > 1 ? 2 : 1
    }

    return { proposedText: text.slice(0, start) + text.slice(end), caret: start }
  }

  const inserted = key === '{Enter}' ? '\n' : key
  // Single-line inputs don't take newlines, and NitroUI has no submit event.
  if (inserted === '\n' && !input.multiline) return null

  return {
    proposedText: text.slice(0, start) + inserted + text.slice(end),
    caret: start + inserted.length,
  }
}
