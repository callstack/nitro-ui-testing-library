import type { TestInstance } from 'test-renderer'

import { type Frame, getWindowFrame } from './device-state'
import { checkAttachableRecognizers, withMockNativeFallback } from './native-view'

export type TextRange = { start: number; end: number }

export type TextInputChange = {
  text: string
  selectedTextRange?: TextRange
  markedTextRange?: TextRange
}

export type TextInputEdit = { text: string; proposedText: string }

type Listener<T> = (value: T) => void

let focusedInput: MockTextInputRef | undefined

export class MockTextInputRef {
  readonly multiline: boolean
  text: string
  selectedTextRange?: TextRange
  markedTextRange?: TextRange
  placeholder?: string
  isFocused = false
  testOnly_attachedGestureRecognizers?: unknown[]

  private beforeTextChange?: (edit: TextInputEdit) => string
  private readonly textListeners = new Set<Listener<TextInputChange>>()
  private readonly selectionListeners = new Set<Listener<TextInputChange>>()

  constructor(multiline: boolean, text: string) {
    this.multiline = multiline
    this.text = text
  }

  setText(text: string) {
    if (text === this.text) return
    this.text = text
    if (this.selectedTextRange) {
      const clamp = (offset: number) => Math.min(offset, text.length)
      this.selectedTextRange = {
        start: clamp(this.selectedTextRange.start),
        end: clamp(this.selectedTextRange.end),
      }
    }
  }

  getFrame(): Frame {
    return getWindowFrame()
  }

  getFrameInWindow(): Frame {
    return getWindowFrame()
  }

  setGestureRecognizers(recognizers?: unknown[]) {
    checkAttachableRecognizers(recognizers)
    this.testOnly_attachedGestureRecognizers = recognizers
  }

  setOnBeforeTextChange(callback: ((edit: TextInputEdit) => string) | undefined) {
    this.beforeTextChange = callback
  }

  focus() {
    if (!this.isFocused) {
      focusedInput?.blur()
      focusedInput = this
      this.isFocused = true
      // External fact: native inputs put the caret at the end of the text when they get focus.
      this.testOnly_select({ start: this.text.length, end: this.text.length })
    }

    return true
  }

  blur() {
    if (focusedInput === this) focusedInput = undefined
    this.isFocused = false
    return true
  }

  addOnTextChangedListener(listener: Listener<TextInputChange>) {
    return subscribe(this.textListeners, listener)
  }

  addOnSelectionChangedListener(listener: Listener<TextInputChange>) {
    return subscribe(this.selectionListeners, listener)
  }

  // External fact: layout never runs under test-renderer, so nothing can call the listener.
  addOnLayoutInvalidatedListener(_listener: () => void) {
    return { remove() {} }
  }

  testOnly_edit(proposedText: string, caret: number): boolean {
    const accepted = this.beforeTextChange
      ? this.beforeTextChange({ text: this.text, proposedText })
      : proposedText
    if (accepted === this.text) return false

    this.text = accepted
    const endOfText = accepted.length
    const wasTransformed = accepted !== proposedText
    const offset = wasTransformed ? endOfText : caret
    this.selectedTextRange = { start: offset, end: offset }
    this.emit(this.textListeners)
    this.emit(this.selectionListeners)
    return true
  }

  testOnly_select(range: TextRange) {
    this.selectedTextRange = range
    this.emit(this.selectionListeners)
  }

  private emit(listeners: Set<Listener<TextInputChange>>) {
    const change: TextInputChange = {
      text: this.text,
      selectedTextRange: this.selectedTextRange,
      markedTextRange: this.markedTextRange,
    }
    const currentListeners = [...listeners]
    for (const listener of currentListeners) listener(change)
  }
}

export function createMockTextInputRef(multiline: boolean, text: string): MockTextInputRef {
  return withMockNativeFallback(new MockTextInputRef(multiline, text), 'TextInput')
}

export function getFocusedTextInput(): MockTextInputRef | undefined {
  return focusedInput
}

export function clearFocusedTextInput() {
  focusedInput = undefined
}

export function getMockTextInputRef(host: TestInstance): MockTextInputRef | undefined {
  const input = host.refValue
  return input instanceof MockTextInputRef ? input : undefined
}

export function getTextInputValue(host: TestInstance): string {
  return getMockTextInputRef(host)?.text ?? getInitialText(host)
}

export function getInitialText(host: TestInstance): string {
  const initialText: unknown = host.props.initialText
  return typeof initialText === 'string' ? initialText : ''
}

function subscribe<T>(listeners: Set<Listener<T>>, listener: Listener<T>) {
  listeners.add(listener)
  return { remove: () => void listeners.delete(listener) }
}
