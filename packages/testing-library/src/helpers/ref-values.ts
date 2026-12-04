import type { TestInstance } from 'test-renderer'

import { type CreateContainer, createFakeListView } from './fake-list-view'
import { HOST_LIST_VIEW, HOST_SCROLL_VIEW, HOST_TEXT_INPUT } from './host-components'
import { createMockTextInputRef } from './mock-text-input-ref'
import { createMockScrollViewRef, createMockViewRef } from './native-view'

/**
 * What a ref to a NitroUI host element receives under test (test-renderer's
 * `createRefValue`). On a device it's the native view, so tests get a
 * stand-in:
 *
 * - `TextInput`: a `MockTextInputRef` that holds text, selection and
 *   listeners. NitroUI's real `TextInput` wires its props to it.
 * - `ListView` (`List`'s host): a fake list that gives every item a cell, a
 *   native container from `createContainer`, and keeps the cells in data
 *   order (`helpers/fake-list-view.ts`).
 * - `ScrollView`: a native view that also holds its scroll offset and callback.
 * - Any other host: a native view that keeps what's assigned to it (such as
 *   `isUserInteractionEnabled`) and the recognizers passed to
 *   `setGestureRecognizers()`. Other calls, like
 *   `ref.current.animate(...).startAnimation()`, are no-ops.
 *
 * test-renderer calls this once per host element and reuses the result for
 * every ref and for `instance.refValue`.
 */
export function createRefValue(instance: TestInstance, createContainer: CreateContainer): object {
  if (instance.type === HOST_TEXT_INPUT) {
    // NitroUI's host factory creates the native input with this text and mode.
    return createMockTextInputRef(
      instance.props.multiline === true,
      instance.props.initialText ?? '',
    )
  }

  if (instance.type === HOST_LIST_VIEW) return createFakeListView(createContainer)
  if (instance.type === HOST_SCROLL_VIEW) return createMockScrollViewRef()
  return createMockViewRef(instance.type)
}
