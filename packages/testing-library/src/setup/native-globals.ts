// Installs stand-ins for the native globals NitroUI expects, so NitroUI
// components can be imported and rendered without a device. Shared by every
// runner's setup entry. Must run before anything imports `nitro-core` or
// `nitro-ui-renderer`.

import { fakeDeviceClasses } from '../helpers/fake-device-hybrids'
import { fakeGestureClasses } from '../helpers/gestures'
import { createNativeStub } from '../helpers/native-stub'
import { requireFromRenderer } from './nitro-packages'

const globals = globalThis as Record<string, unknown>

// The NitroUI bundler defines `__DEV__` in app builds.
globals.__DEV__ ??= true

// `nitro-core` reads its JSI proxy at import time: it throws without one and
// warns if the proxy's version differs from its own.
globals.NitroModulesProxy ??= {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- `require` returns `any`
  version: (requireFromRenderer('nitro-core/package.json') as { version: string }).version,
  getHybridClass: (name: string) =>
    fakeGestureClasses[name] ?? fakeDeviceClasses[name] ?? createNativeStub(name),
  createHybridObject: (name: string) => createNativeStub(name),
  hasHybridObject: () => true,
  hasNativeState: () => true,
  getAllHybridObjectNames: () => [],
}

// The layout engine is a JSI global. Only constant lookups happen at import
// time; layout itself never runs under test-renderer.
globals.nitroLayout ??= createNativeStub('nitroLayout')
