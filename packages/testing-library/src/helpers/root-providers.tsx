import { ViewControllerContext } from 'nitro-ui-renderer'
import { dirname, join } from 'node:path'
import type { Context, ReactNode } from 'react'

import { testViewController } from './fake-view-controller'
import { testRenderer } from './test-renderer-context'

type RootLayoutContextType = Context<(() => void) | undefined>
type RendererContextType = Context<unknown>

/** NitroUI's contexts that `renderRoot()` provides but the package doesn't export. */
export type PrivateContexts = {
  RootLayoutContext: RootLayoutContextType
  RendererContext: RendererContextType
}

let privateContexts: Promise<PrivateContexts> | undefined

/**
 * NitroUI's `TextInput` reads the layout context that `renderRoot()`
 * provides, and `List` reads the renderer context. The contexts aren't
 * exported, so they're loaded from the renderer's sources by path. A dynamic
 * `import()` goes through the test runner's module system, so it's the same
 * module instance the components use.
 *
 * TODO: import them from 'nitro-ui-renderer' once NitroUI exports them.
 */
export function loadPrivateContexts(): Promise<PrivateContexts> {
  if (privateContexts == null) {
    privateContexts = Promise.all([
      loadContext<RootLayoutContextType>('RootLayoutContext'),
      loadContext<RendererContextType>('RendererContext'),
    ]).then(([RootLayoutContext, RendererContext]) => ({ RootLayoutContext, RendererContext }))
  }

  return privateContexts
}

/**
 * The contexts `renderRoot()` provides. The view controller stands in for the
 * one hosting the root on a device, and the renderer for NitroUI's own
 * renderer (`helpers/test-renderer-context.ts`).
 */
export function RootProviders({
  contexts: { RootLayoutContext, RendererContext },
  children,
}: {
  contexts: PrivateContexts
  children: ReactNode
}) {
  return (
    <RendererContext.Provider value={testRenderer}>
      <ViewControllerContext.Provider value={testViewController as never}>
        <RootLayoutContext.Provider value={testRenderer.requestLayout}>
          {children}
        </RootLayoutContext.Provider>
      </ViewControllerContext.Provider>
    </RendererContext.Provider>
  )
}

async function loadContext<T>(name: string): Promise<T> {
  const rendererRoot = dirname(require.resolve('nitro-ui-renderer/package.json'))
  const path = join(rendererRoot, `src/contexts/${name}.ts`)
  const module: Record<string, T | undefined> = await import(path)
  const context = module[name]
  if (context === undefined) {
    throw new Error(`Expected NitroUI to export ${name} from ${path}.`)
  }

  return context
}
