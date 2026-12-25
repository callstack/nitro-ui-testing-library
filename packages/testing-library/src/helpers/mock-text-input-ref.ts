import type { TestInstance } from 'test-renderer'

import { type Frame, getViewFrame } from './device-state'
import { checkAttachableRecognizers, withMockNativeFallback } from './native-view'

export type TextRange = { start: number; end: number }

export type TextInputChange = {
  text: string
  selectedTextRange?: TextRange
  markedTextRange?: TextRange
}

export type TextInputEdit = { text: string; proposedText: string }

type Listener<T> = (value: T) => void

// Like on a device, only one input has focus at a time.
let focusedInput: MockTextInputRef | undefined

/**
 * A JS stand-in for NitroUI's native `TextInput` view (see
 * `specs/TextInput/TextInput.nitro.ts`), used as the host element's ref value.
 * It owns the text and selection, like the native view does. NitroUI's real
 * `TextInput` subscribes to it through its host ref, and `userEvent.type()`
 * drives edits through those same listeners.
 *
 * It behaves like the native input rather than recording calls: its methods
 * are not `jest.fn()` spies.
 */
export class MockTextInputRef {
  readonly multiline: boolean
  text: string
  selectedTextRange?: TextRange
  markedTextRange?: TextRange
  placeholder?: string
  isFocused = false
  /** Recognizers attached with `setGestureRecognizers()`, as on any native view. */
  testOnly_attachedGestureRecognizers?: unknown[]

  private beforeTextChange?: (edit: TextInputEdit) => string
  private readonly textListeners = new Set<Listener<TextInputChange>>()
  private readonly selectionListeners = new Set<Listener<TextInputChange>>()

  constructor(multiline: boolean, text: string) {
    this.multiline = multiline
    this.text = text
  }

  /** Replaces the text without edit events, keeping the selection in bounds. */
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
    return getViewFrame()
  }

  getFrameInWindow(): Frame {
    return getViewFrame()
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
      // Native inputs place the caret at the end when they gain focus.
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

  addOnLayoutInvalidatedListener(_listener: () => void) {
    // Layout never runs under test-renderer.
    return { remove() {} }
  }

  /**
   * Applies a user edit: asks `onBeforeTextChange` to accept, reject, or
   * transform `proposedText`, then reports the change. Returns whether the
   * text changed.
   */
  testOnly_edit(proposedText: string, caret: number): boolean {
    const accepted = this.beforeTextChange
      ? this.beforeTextChange({ text: this.text, proposedText })
      : proposedText
    if (accepted === this.text) return false

    this.text = accepted
    // A transformed edit has no obvious caret position; put it at the end.
    const offset = accepted === proposedText ? caret : accepted.length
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

/**
 * Creates a `MockTextInputRef`. Methods of NitroUI's base `View` that it
 * doesn't model (`animate`, `setScale`, ...) fall back to no-op native stubs,
 * so ref code that calls them still runs.
 */
export function createMockTextInputRef(multiline: boolean, text: string): MockTextInputRef {
  return withMockNativeFallback(new MockTextInputRef(multiline, text), 'TextInput')
}

/** The focused input, if any: what `Keyboard.dismiss()` blurs. */
export function getFocusedTextInput(): MockTextInputRef | undefined {
  return focusedInput
}

/** Forgets the focused input, between tests. */
export function clearFocusedTextInput() {
  focusedInput = undefined
}

/** The `MockTextInputRef` behind a host `TextInput`: what its ref receives. */
export function getMockTextInputRef(host: TestInstance): MockTextInputRef | undefined {
  const input = host.refValue
  return input instanceof MockTextInputRef ? input : undefined
}

/**
 * The text a host `TextInput` currently shows: the mock native input's text,
 * which starts as `defaultValue` and follows edits and `setText()`.
 */
export function getTextInputValue(host: TestInstance): string {
  return getMockTextInputRef(host)?.text ?? getInitialText(host)
}

/** The text NitroUI's `TextInput` passes to its host element on mount. */
export function getInitialText(host: TestInstance): string {
  const initialText: unknown = host.props.initialText
  return typeof initialText === 'string' ? initialText : ''
}

function subscribe<T>(listeners: Set<Listener<T>>, listener: Listener<T>) {
  listeners.add(listener)
  return { remove: () => void listeners.delete(listener) }
}
