import { createElement, type ReactNode } from 'react'
import { createPortal, flushSync } from 'test-renderer'

import { isCellContainer } from './fake-list-view'
import { HOST_LIST_CELL } from './host-components'

/** What NitroUI's `List` reads from `RendererContext`: a native container and a renderer. */
type ReactRoot = { rootView: object }

/**
 * Stands in for the NitroUI renderer that `renderRoot()` provides through
 * `RendererContext`, for components that render into native containers:
 * `List` portals each row into the content view of a native cell. Under test,
 * the fake list (`helpers/fake-list-view.ts`) hands out test-renderer
 * containers as content views, so rows portal into them.
 *
 * Containers are transparent, so each row is wrapped in a `ListCell` host
 * element, which stands for the cell's native content view. It gives each
 * row one element to scope queries to, even when the row has several roots.
 */
export const testRenderer = {
  createPortal(children: ReactNode, container: ReactRoot, key: string) {
    if (!isCellContainer(container.rootView)) {
      throw new Error('Portals into native views other than List cells are not supported yet.')
    }
    return createPortal(createElement(HOST_LIST_CELL, null, children), container.rootView, key)
  },
  flushSync(update: () => void) {
    flushSync(update)
  },
  // Layout never runs under test-renderer.
  requestLayout() {},
  requestPortalLayout(_container: ReactRoot) {},
}
