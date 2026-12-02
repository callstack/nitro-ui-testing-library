// Plain JS stand-ins for NitroUI's native gesture recognizers. Unlike native
// stubs, they keep the properties apps assign (`onTap`, `isEnabled`, ...), so
// events can find and call the handlers.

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

type Point = { x: number; y: number }
type Handler<Recognizer> = (recognizer: Recognizer, view: unknown) => void
type ShouldBegin<Recognizer> = (recognizer: Recognizer, view: unknown) => boolean

class GestureRecognizer {
  isEnabled = true
  numberOfTouches = 0
  state: number = GestureState.Possible

  dispose() {}
}

class TapGestureRecognizer extends GestureRecognizer {
  numberOfTapsRequired = 1
  numberOfTouchesRequired = 1
  onTap?: Handler<TapGestureRecognizer>
  gestureRecognizerShouldBegin?: ShouldBegin<TapGestureRecognizer>
}

class LongPressGestureRecognizer extends GestureRecognizer {
  minimumPressDuration = 0.5
  allowableMovement = 10
  numberOfTapsRequired = 0
  numberOfTouchesRequired = 1
  onLongPress?: Handler<LongPressGestureRecognizer>
  gestureRecognizerShouldBegin?: ShouldBegin<LongPressGestureRecognizer>
}

class PanGestureRecognizer extends GestureRecognizer {
  minimumNumberOfTouches = 1
  maximumNumberOfTouches = Number.POSITIVE_INFINITY
  onPan?: Handler<PanGestureRecognizer>
  gestureRecognizerShouldBegin?: ShouldBegin<PanGestureRecognizer>

  /** Set by `userEvent.pan()` while a pan runs. */
  currentTranslation: Point = { x: 0, y: 0 }
  /** Set by `userEvent.pan()` while a pan runs, in points per second. */
  currentVelocity: Point = { x: 0, y: 0 }

  // The view argument picks the coordinate space on a device. Fake pans have
  // no transforms to account for, so every view gets the same values.
  translation(_inParent?: unknown): Point {
    return { ...this.currentTranslation }
  }

  velocity(_inParent?: unknown): Point {
    return { ...this.currentVelocity }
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
