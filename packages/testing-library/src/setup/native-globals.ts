import { fakeDeviceClasses } from '../helpers/fake-device-hybrids'
import { fakeGestureClasses } from '../helpers/gestures'
import { createNativeStub } from '../helpers/native-stub'
import { requireFromRenderer } from './nitro-packages'

const globals = globalThis as Record<string, unknown>

globals.__DEV__ ??= true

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

globals.nitroLayout ??= createNativeStub('nitroLayout')
