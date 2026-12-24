import type { ViewController, WindowScene } from 'nitro-ui-renderer'
import { RootProviders as NitroRootProviders } from 'nitro-ui-renderer/testing'
import type { ReactNode } from 'react'

import { testViewController } from './fake-view-controller'
import { testWindowScene } from './fake-window-scene'
import { testRenderer } from './test-renderer-context'

// oxlint-disable-next-line typescript/no-unsafe-type-assertion, quality/no-chained-type-assertions -- its proxy answers the members the type leaves out
const viewController = testViewController as unknown as ViewController
// oxlint-disable-next-line typescript/no-unsafe-type-assertion, quality/no-chained-type-assertions -- its proxy answers the members the type leaves out
const scene = testWindowScene as unknown as WindowScene

/**
 * Provides what NitroUI's `renderRoot()` provides on a device: the renderer
 * that owns the tree (for `List` portals), the view controller hosting it and
 * the window scene (for `useWindowScene()`).
 */
export function RootProviders({ children }: { children: ReactNode }) {
  return (
    <NitroRootProviders renderer={testRenderer} viewController={viewController} scene={scene}>
      {children}
    </NitroRootProviders>
  )
}
