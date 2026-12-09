import type { TestInstance } from 'test-renderer'

import { createFakeListView } from './fake-list-view'
import { HOST_LIST_VIEW, HOST_SCROLL_VIEW, HOST_TEXT_INPUT } from './host-components'
import { createMockTextInputRef } from './mock-text-input-ref'
import { createMockScrollViewRef, createMockViewRef } from './native-view'

export function createRefValue(instance: TestInstance): object {
  if (instance.type === HOST_TEXT_INPUT) {
    // NitroUI's host factory creates the native input with this text and mode.
    return createMockTextInputRef(
      instance.props.multiline === true,
      instance.props.initialText ?? '',
    )
  }

  if (instance.type === HOST_LIST_VIEW) return createFakeListView(instance)
  if (instance.type === HOST_SCROLL_VIEW) return createMockScrollViewRef()
  return createMockViewRef(instance.type)
}
