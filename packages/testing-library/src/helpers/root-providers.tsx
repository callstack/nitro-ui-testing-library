import type { ViewController, WindowScene } from 'nitro-ui-renderer'
import { RootProviders as NitroRootProviders } from 'nitro-ui-renderer/testing'
import type { ReactNode } from 'react'

import { testViewController } from './fake-view-controller'
import { testWindowScene } from './fake-window-scene'
import { testRenderer } from './test-renderer-context'

/**
 * Provides what NitroUI's `renderRoot()` provides on a device: the renderer
 * that owns the tree (for `List` portals), the view controller hosting it and
 * the window scene (for `useWindowScene()`).
 */
export function RootProviders({ children }: { children: ReactNode }) {
  return (
    <NitroRootProviders
      renderer={testRenderer}
      viewController={testViewController as unknown as ViewController}
      scene={testWindowScene as unknown as WindowScene}
    >
      {children}
    </NitroRootProviders>
  )
}
