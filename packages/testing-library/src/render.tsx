import type { ComponentType, ReactElement } from 'react'
import { createRoot, type JsonElement, type TestInstance } from 'test-renderer'

import { act } from './act'
import { addToCleanupQueue } from './cleanup'
import { applyDeviceOptions, type DeviceOptions } from './device'
import { TEXT_COMPONENT_TYPES } from './helpers/host-components'
import { createRefValue } from './helpers/ref-values'
import { RootProviders } from './helpers/root-providers'
import { validateElement } from './helpers/validate-element'
import { setRenderResult } from './screen'
import { type BoundQueries, within } from './within'

export type RenderOptions = {
  /** Renders around the element, e.g. for context providers. */
  wrapper?: ComponentType<{ children: ReactElement }>
  /** The device to start on, e.g. `{ colorScheme: 'dark' }`. See `device`. */
  device?: DeviceOptions
}

export type RenderResult = BoundQueries & {
  rerender: (element: ReactElement) => Promise<void>
  unmount: () => Promise<void>
  /**
   * Returns the rendered tree as JSON, for snapshots. A single root element is
   * returned on its own; multiple root elements stay wrapped in a fragment.
   */
  toJSON: () => JsonElement | null
  /** The renderer's root container. Its `type` is an empty string. */
  readonly container: TestInstance
  /** The first rendered host element. */
  readonly root: TestInstance | null
}

/**
 * Renders a NitroUI element with test-renderer instead of native views. The
 * result is also available as `screen`.
 */
export async function render(
  element: ReactElement,
  { wrapper: Wrapper, device }: RenderOptions = {},
): Promise<RenderResult> {
  if (device) await applyDeviceOptions(device)
  const renderer = createRoot({
    textComponentTypes: TEXT_COMPONENT_TYPES,
    createRefValue,
    validateElement,
  })

  const wrap = (element: ReactElement) => (
    <RootProviders>{Wrapper ? <Wrapper>{element}</Wrapper> : element}</RootProviders>
  )

  await act(() => renderer.render(wrap(element)))

  const rerender = async (element: ReactElement) => {
    await act(() => renderer.render(wrap(element)))
  }

  let isUnmounted = false
  const unmount = async () => {
    if (isUnmounted) return
    isUnmounted = true
    await act(() => renderer.unmount())
  }

  const toJSON = (): JsonElement | null => {
    if (isUnmounted) return null
    const json = renderer.container.toJSON()
    if (json == null || json.children.length === 0) return null
    const [first] = json.children
    const isSingle = json.children.length === 1
    if (isSingle && first !== undefined && typeof first !== 'string') return first
    return json
  }

  addToCleanupQueue(unmount)

  const result = {
    ...within(renderer.container),
    rerender,
    unmount,
    toJSON,
    get isDetached(): boolean {
      return isUnmounted
    },
    get container(): TestInstance {
      return renderer.container
    },
    get root(): TestInstance | null {
      const first = renderer.container.children[0]
      return typeof first === 'string' ? null : (first ?? null)
    },
  }

  setRenderResult(result)
  return result
}
