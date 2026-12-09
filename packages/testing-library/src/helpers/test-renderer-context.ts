import type { ReactNode } from 'react'
import { createPortal, flushSync } from 'test-renderer'

import { isCellContainer } from './fake-list-view'

type ReactRoot = { rootView: object }

export const testRenderer = {
  createPortal(children: ReactNode, container: ReactRoot, key: string) {
    if (!isCellContainer(container.rootView)) {
      throw new Error('Portals into native views other than List cells are not supported yet.')
    }

    return createPortal(children, container.rootView, key)
  },
  flushSync(update: () => void) {
    flushSync(update)
  },
  requestLayout() {},
  requestPortalLayout(_container: ReactRoot) {},
}
