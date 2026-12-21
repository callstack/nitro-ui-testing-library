import type { ComponentType, ReactElement } from 'react'
import { createRoot, type JsonElement, type TestInstance } from 'test-renderer'

import { act } from './act'
import { addToCleanupQueue } from './cleanup'
import { applyDeviceOptions, type DeviceOptions } from './device'
import { TEXT_COMPONENT_TYPES } from './helpers/host-components'
import { trackMountedContainer, untrackMountedContainer } from './helpers/native-children'
import { createRefValue } from './helpers/ref-values'
import { RootProviders } from './helpers/root-providers'
import { setRenderResult } from './screen'
import { within } from './within'

export type RenderOptions = {
  /** Renders around the element, e.g. for context providers. */
  wrapper?: ComponentType<{ children: ReactElement }>
  /** The device to start on, e.g. `{ colorScheme: 'dark' }`. See `device`. */
  device?: DeviceOptions
}

export type RenderResult = Awaited<ReturnType<typeof render>>

/**
 * Renders a NitroUI element with test-renderer instead of native views. The
 * result is also available as `screen`.
 */
export async function render(
  element: ReactElement,
  { wrapper: Wrapper, device }: RenderOptions = {},
) {
  if (device) await applyDeviceOptions(device)
  const renderer = createRoot({
    textComponentTypes: TEXT_COMPONENT_TYPES,
    createRefValue,
  })

  const wrap = (element: ReactElement) => (
    <RootProviders>{Wrapper ? <Wrapper>{element}</Wrapper> : element}</RootProviders>
  )

  let isUnmounted = false
  const rerender = async (element: ReactElement) => {
    if (!isUnmounted) trackMountedContainer(renderer.container)
    await act(() => renderer.render(wrap(element)))
  }

  const unmount = async () => {
    if (isUnmounted) return
    isUnmounted = true
    untrackMountedContainer(renderer.container)
    await act(() => renderer.unmount())
  }

  // Registered before the first render, so a tree that fails the native
  // children check still unmounts after the test.
  addToCleanupQueue(unmount)
  trackMountedContainer(renderer.container)
  await act(() => renderer.render(wrap(element)))

  /**
   * Returns the rendered tree as JSON, for snapshots. A single root element is
   * returned on its own; multiple root elements stay wrapped in a fragment.
   */
  const toJSON = (): JsonElement | null => {
    if (isUnmounted) return null
    const json = renderer.container.toJSON()
    if (json == null || json.children.length === 0) return null
    const [first] = json.children
    if (json.children.length === 1 && typeof first !== 'string') return first!
    return json
  }

  const result = {
    ...within(renderer.container),
    rerender,
    unmount,
    toJSON,
    /** The renderer's root container. Its `type` is an empty string. */
    get container(): TestInstance {
      return renderer.container
    },
    /** The first rendered host element. */
    get root(): TestInstance | null {
      const first = renderer.container.children[0]
      return typeof first === 'string' ? null : (first ?? null)
    },
  }

  setRenderResult(result)
  return result
}
