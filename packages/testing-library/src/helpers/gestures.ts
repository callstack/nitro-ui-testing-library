// Plain JS stand-ins for NitroUI's native gesture recognizers. Unlike native
// stubs, they keep the properties apps assign (`onTap`, `isEnabled`, ...), so
// events can find and call the handlers. They also keep the gesture relations
// (`shouldRecognizeSimultaneouslyWith`, ...), which `tap` asks
// (`user-event/touch-arbiter.ts`).

import { getTouchLocation, type Point } from './device-state'

// Mirrors `GestureRecognizerState` in nitro-ui-renderer. Kept local so this
// module loads before NitroUI does.
export const GestureState = {
  Possible: 0,
  Began: 1,
  Changed: 2,
  Ended: 3,
  Cancelled: 4,
  Failed: 5,
} as const

type Handler<Recognizer> = (recognizer: Recognizer, view: unknown) => void
type ShouldBegin<Recognizer> = (recognizer: Recognizer, view: unknown) => boolean
type Relation<Recognizer> = (recognizer: Recognizer, other: GestureRecognizer) => boolean

class GestureRecognizer {
  isEnabled = true
  numberOfTouches = 0
  state: number = GestureState.Possible
  #disposed = false

  /**
   * On a device, `dispose()` detaches the recognizer from its view for good.
   * Not part of NitroUI's API: lets hit testing treat it as detached.
   */
  get testOnly_isDisposed(): boolean {
    return this.#disposed
  }

  /** Every view fills the window, so the touch is at the same point in each. */
  location(_inView: unknown): Point {
    return getTouchLocation()
  }

  dispose() {
    this.#disposed = true
  }
}

class TapGestureRecognizer extends GestureRecognizer {
  numberOfTapsRequired = 1
  numberOfTouchesRequired = 1
  onTap?: Handler<TapGestureRecognizer>
  gestureRecognizerShouldBegin?: ShouldBegin<TapGestureRecognizer>
  shouldRecognizeSimultaneouslyWith?: Relation<TapGestureRecognizer>
  shouldRequireFailureOf?: Relation<TapGestureRecognizer>
  shouldBeRequiredToFailBy?: Relation<TapGestureRecognizer>
}

class LongPressGestureRecognizer extends GestureRecognizer {
  minimumPressDuration = 0.5
  allowableMovement = 10
  numberOfTapsRequired = 0
  numberOfTouchesRequired = 1
  onLongPress?: Handler<LongPressGestureRecognizer>
  gestureRecognizerShouldBegin?: ShouldBegin<LongPressGestureRecognizer>
  shouldRecognizeSimultaneouslyWith?: Relation<LongPressGestureRecognizer>
  shouldRequireFailureOf?: Relation<LongPressGestureRecognizer>
  shouldBeRequiredToFailBy?: Relation<LongPressGestureRecognizer>
}

class PanGestureRecognizer extends GestureRecognizer {
  minimumNumberOfTouches = 1
  maximumNumberOfTouches = Number.POSITIVE_INFINITY
  onPan?: Handler<PanGestureRecognizer>
  gestureRecognizerShouldBegin?: ShouldBegin<PanGestureRecognizer>
  shouldRecognizeSimultaneouslyWith?: Relation<PanGestureRecognizer>
  shouldRequireFailureOf?: Relation<PanGestureRecognizer>
  shouldBeRequiredToFailBy?: Relation<PanGestureRecognizer>

  // Nothing simulates pans yet, so the finger never moves.
  translation(_inParent?: unknown): Point {
    return { x: 0, y: 0 }
  }

  velocity(_inParent?: unknown): Point {
    return { x: 0, y: 0 }
  }
}

// Exported under `Fake*` names so library code can't mix them up with the real
// NitroUI types. The class names themselves match NitroUI, which is what
// snapshots print.
export {
  GestureRecognizer as FakeGestureRecognizer,
  LongPressGestureRecognizer as FakeLongPressGestureRecognizer,
  PanGestureRecognizer as FakePanGestureRecognizer,
  TapGestureRecognizer as FakeTapGestureRecognizer,
}

/** Hybrid class names from nitro-ui-renderer's generated bindings. */
export const fakeGestureClasses: Record<string, unknown> = {
  'renderer.GestureRecognizer': GestureRecognizer,
  'renderer.TapGestureRecognizer': TapGestureRecognizer,
  'renderer.LongPressGestureRecognizer': LongPressGestureRecognizer,
  'renderer.PanGestureRecognizer': PanGestureRecognizer,
}
