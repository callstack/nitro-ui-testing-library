import type { ComponentType, ReactElement } from 'react'
import { createRoot, type JsonElement, type Root, type TestInstance } from 'test-renderer'

import { act } from './act'
import { addToCleanupQueue } from './cleanup'
import { applyDeviceOptions, type DeviceOptions } from './device'
import { TEXT_COMPONENT_TYPES } from './helpers/host-components'
import { createRefValue } from './helpers/ref-values'
import { loadPrivateContexts, RootProviders } from './helpers/root-providers'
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
  const contexts = await loadPrivateContexts()
  const renderer: Root = createRoot({
    textComponentTypes: TEXT_COMPONENT_TYPES,
    // Native views such as a `List` create containers in this root.
    createRefValue: (instance) =>
      createRefValue(instance, (type) => renderer.createContainer(type)),
  })

  const wrap = (element: ReactElement) => (
    <RootProviders contexts={contexts}>
      {Wrapper ? <Wrapper>{element}</Wrapper> : element}
    </RootProviders>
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

  addToCleanupQueue(unmount)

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
