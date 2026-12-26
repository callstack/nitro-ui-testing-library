import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import { HOST_TEXT_INPUT } from '../helpers/host-components'
import { getMockTextInputRef, type MockTextInputRef } from '../helpers/mock-text-input-ref'
import { isTouchBlocked } from './hit-test'
import { describeElement } from './is-mounted'

type Edit = { proposedText: string; caret: number }

const SPECIAL_KEYS = /(\{Backspace\}|\{Enter\})/

export async function type(element: TestInstance, text: string): Promise<void> {
  const input = getTextInput(element)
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
    throw new Error(`type() works only with TextInput elements, got: ${describeElement(element)}`)
  }

  const input = getMockTextInputRef(element)
  if (input == null) {
    throw new Error('type() could not find the native TextInput. Is it still mounted?')
  }

  return input
}

function splitKeys(text: string): string[] {
  return text
    .split(SPECIAL_KEYS)
    .flatMap((part) => (SPECIAL_KEYS.test(part) ? [part] : Array.from(part)))
}

function getEdit(input: MockTextInputRef, key: string): Edit | null {
  const { text } = input
  const selection = input.selectedTextRange ?? { start: text.length, end: text.length }
  let { start } = selection
  const { end } = selection

  if (key === '{Backspace}') {
    if (start === end) {
      if (start === 0) return null
      const isEndOfSurrogatePair = start > 1 && /[\uDC00-\uDFFF]/.test(text.charAt(start - 1))
      start -= isEndOfSurrogatePair ? 2 : 1
    }

    return { proposedText: text.slice(0, start) + text.slice(end), caret: start }
  }

  const inserted = key === '{Enter}' ? '\n' : key
  // External fact: NitroUI has no submit event, so Enter does nothing in a single-line input.
  const isNewlineInSingleLineInput = inserted === '\n' && !input.multiline
  if (isNewlineInSingleLineInput) return null

  return {
    proposedText: text.slice(0, start) + inserted + text.slice(end),
    caret: start + inserted.length,
  }
}
