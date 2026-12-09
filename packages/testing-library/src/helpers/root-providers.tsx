import { ViewControllerContext } from 'nitro-ui-renderer'
import { dirname, join } from 'node:path'
import type { Context, ReactNode } from 'react'

import { testViewController } from './fake-view-controller'
import { testRenderer } from './test-renderer-context'

type RootLayoutContextType = Context<(() => void) | undefined>
type RendererContextType = Context<unknown>

export type PrivateContexts = {
  RootLayoutContext: RootLayoutContextType
  RendererContext: RendererContextType
}

let privateContexts: Promise<PrivateContexts> | undefined

export function loadPrivateContexts(): Promise<PrivateContexts> {
  if (privateContexts == null) {
    privateContexts = Promise.all([
      importRendererContextByName<RootLayoutContextType>('RootLayoutContext'),
      importRendererContextByName<RendererContextType>('RendererContext'),
    ]).then(([RootLayoutContext, RendererContext]) => ({ RootLayoutContext, RendererContext }))
  }

  return privateContexts
}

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

async function importRendererContextByName<T>(name: string): Promise<T> {
  const rendererRoot = dirname(require.resolve('nitro-ui-renderer/package.json'))
  const path = join(rendererRoot, `src/contexts/${name}.ts`)
  const module: Record<string, T | undefined> = await import(path)
  const context = module[name]
  if (context === undefined) {
    throw new Error(`Expected NitroUI to export ${name} from ${path}.`)
  }

  return context
}
