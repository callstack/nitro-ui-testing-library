import type { ReactRoot, RendererContextValue } from 'nitro-ui-renderer/testing'
import type { ReactNode } from 'react'
import { createPortal, flushSync } from 'test-renderer'

import { isCellContainer } from './fake-list-view'

export const testRenderer: RendererContextValue = {
  createPortal(children: ReactNode, container: ReactRoot, key: string) {
    const cell: object = container.rootView
    if (!isCellContainer(cell)) {
      throw new Error('Portals into native views other than List cells are not supported yet.')
    }

    return createPortal(children, cell, key)
  },
  flushSync(update: () => void) {
    flushSync(update)
  },
}
