// Plain JS stand-ins for nitro-ui-navigation's native hosts. The navigators
// render screens as host views, so the fakes only keep what JS reads back:
// a screen's view controller, and the listeners `userEvent` calls for a
// native back action or tab selection. Loaded before NitroUI, so they must
// not import it. Keep them in sync with nitro-ui-navigation's
// `src/specs/*.nitro.ts`.
import { createDeviceViewController, type DeviceViewController } from './fake-view-controller'

type Subscription = { remove(): void }

/** What `userEvent.goBack()` calls on a stack. */
export type StackBackEvents = {
  /** Reports a completed native back action that removed `count` screens. */
  testOnly_emitPop(count: number): void
}

/** What `userEvent.selectTab()` calls on a tab bar. */
export type TabSelectionEvents = {
  /** Reports that the user selected the tab at `index` in the native tab bar. */
  testOnly_emitTabSelected(index: number): void
}

/**
 * Mirrors `specs/NavigationScreen.nitro.ts`. Its view controller reports the
 * simulated device, so a screen's size follows `device.setSize()`. The
 * header and tab bar properties are only set by the host's prop setters,
 * which don't run under test-renderer: tests read the host's props instead.
 */
class NavigationScreen {
  #viewController: DeviceViewController = createDeviceViewController(
    'NavigationScreen.viewController',
  )

  get viewController(): DeviceViewController {
    return this.#viewController
  }
}

/** Mirrors `specs/NavigationStack.nitro.ts`. */
class NavigationStack implements StackBackEvents {
  #popListeners = new Set<(count: number) => void>()

  // There's no native controller hierarchy to attach to.
  attachTo(_parent: unknown) {}
  removeFromParent() {}

  addOnPopListener(listener: (count: number) => void): Subscription {
    return addListener(this.#popListeners, listener)
  }

  testOnly_emitPop(count: number) {
    for (const listener of [...this.#popListeners]) listener(count)
  }
}

/** Mirrors `specs/NavigationTabs.nitro.ts`. */
class NavigationTabs implements TabSelectionEvents {
  #selectedIndex = 0
  #tabSelectedListeners = new Set<(index: number) => void>()

  get selectedIndex(): number {
    return this.#selectedIndex
  }

  set selectedIndex(index: number) {
    this.#selectedIndex = index
  }

  attachTo(_parent: unknown) {}
  removeFromParent() {}

  addOnTabSelectedListener(listener: (index: number) => void): Subscription {
    return addListener(this.#tabSelectedListeners, listener)
  }

  testOnly_emitTabSelected(index: number) {
    for (const listener of [...this.#tabSelectedListeners]) listener(index)
  }
}

function addListener<T>(listeners: Set<(value: T) => void>, listener: (value: T) => void) {
  listeners.add(listener)
  return { remove: () => void listeners.delete(listener) }
}

/** Hybrid class names from nitro-ui-navigation's generated bindings. */
export const fakeNavigationClasses: Record<string, unknown> = {
  'navigation.NavigationScreen': NavigationScreen,
  'navigation.NavigationStack': NavigationStack,
  'navigation.NavigationTabs': NavigationTabs,
}
