import { ViewControllerContext } from 'nitro-ui-renderer'
import { dirname, join } from 'node:path'
import type { Context, ReactNode } from 'react'

type RootLayoutContextType = Context<(() => void) | undefined>

let rootLayoutContext: Promise<RootLayoutContextType> | undefined

/**
 * NitroUI's `TextInput` reads the layout context that `renderRoot()` provides.
 * The context isn't exported, so it's loaded from the renderer's sources by
 * path. A dynamic `import()` goes through the test runner's module system, so
 * it's the same module instance `TextInput` uses.
 *
 * TODO: import it from 'nitro-ui-renderer' once NitroUI exports it.
 */
export function loadRootLayoutContext(): Promise<RootLayoutContextType> {
  if (rootLayoutContext == null) {
    const rendererRoot = dirname(require.resolve('nitro-ui-renderer/package.json'))
    const path = join(rendererRoot, 'src/contexts/RootLayoutContext.ts')
    rootLayoutContext = import(path).then(
      (module: { RootLayoutContext: RootLayoutContextType }) => module.RootLayoutContext,
    )
  }
  return rootLayoutContext
}

// Layout never runs under test-renderer, so layout requests are ignored.
const requestLayout = () => {}

const noSubscription = { remove() {} }

// `renderRoot()` also provides the hosting view controller to the tree. Hooks
// such as `useSafeAreaInsets()` and `useKeyboardInset()` read from it, so
// tests get a minimal stand-in: zero insets that never change.
const testViewController = {
  view: {
    safeAreaInsets: { top: 0, right: 0, bottom: 0, left: 0 },
  },
  addOnSafeAreaInsetsChangedListener: () => noSubscription,
  keyboardInset: 0,
  addOnKeyboardInsetChangedListener: () => noSubscription,
}

/** The contexts `renderRoot()` provides, minus the native renderer itself. */
export function RootProviders({
  rootLayoutContext: RootLayoutContext,
  children,
}: {
  rootLayoutContext: RootLayoutContextType
  children: ReactNode
}) {
  return (
    <ViewControllerContext.Provider value={testViewController as never}>
      <RootLayoutContext.Provider value={requestLayout}>{children}</RootLayoutContext.Provider>
    </ViewControllerContext.Provider>
  )
}
