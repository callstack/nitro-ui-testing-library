import { getWindowCenter, type Point } from './device-state'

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

  get testOnly_isDisposed(): boolean {
    return this.#disposed
  }

  location(_inView: unknown): Point {
    return getWindowCenter()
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

  translation(_inParent?: unknown): Point {
    return { x: 0, y: 0 }
  }

  velocity(_inParent?: unknown): Point {
    return { x: 0, y: 0 }
  }
}

export {
  GestureRecognizer as FakeGestureRecognizer,
  LongPressGestureRecognizer as FakeLongPressGestureRecognizer,
  PanGestureRecognizer as FakePanGestureRecognizer,
  TapGestureRecognizer as FakeTapGestureRecognizer,
}

export const fakeGestureClasses: Record<string, unknown> = {
  'renderer.GestureRecognizer': GestureRecognizer,
  'renderer.TapGestureRecognizer': TapGestureRecognizer,
  'renderer.LongPressGestureRecognizer': LongPressGestureRecognizer,
  'renderer.PanGestureRecognizer': PanGestureRecognizer,
}
