import type { ReactNode } from 'react'
import { createPortal, flushSync } from 'test-renderer'

import { getCellList } from './fake-list-view'

/** What NitroUI's `List` reads from `RendererContext`: a native container and a renderer. */
type ReactRoot = { rootView: object }

/**
 * Stands in for the NitroUI renderer that `renderRoot()` provides through
 * `RendererContext`, for components that render into native containers:
 * `List` portals each row into the content view of a native cell. Under test
 * there are no native cells, so a row goes into the list's host element, and
 * queries and `toJSON()` find it there.
 */
export const testRenderer = {
  createPortal(children: ReactNode, container: ReactRoot, key: string) {
    const list = getCellList(container.rootView)
    if (list === undefined) {
      throw new Error('Portals into native views other than List cells are not supported yet.')
    }
    return createPortal(children, list, key)
  },
  flushSync(update: () => void) {
    flushSync(update)
  },
  // Layout never runs under test-renderer.
  requestLayout() {},
  requestPortalLayout(_container: ReactRoot) {},
}
