import {
  GestureRecognizerState,
  LongPressGestureRecognizer,
  PanGestureRecognizer,
  TapGestureRecognizer,
  Text,
  View,
  type ViewRef,
} from 'nitro-ui-renderer'
import { useEffect, useMemo, useRef, useState } from 'react'

import { render, screen, userEvent } from '..'

function createTap(onTap: TapGestureRecognizer['onTap']) {
  const recognizer = new TapGestureRecognizer()
  recognizer.onTap = onTap
  return recognizer
}

function createLongPress(
  minimumPressDuration: number,
  onLongPress: LongPressGestureRecognizer['onLongPress'],
) {
  const recognizer = new LongPressGestureRecognizer()
  recognizer.minimumPressDuration = minimumPressDuration
  recognizer.onLongPress = onLongPress
  return recognizer
}

describe('tap', () => {
  test('runs onTap, with the recognizer and the native view', async () => {
    const calls: unknown[][] = []
    const tap = createTap((recognizer, view) => calls.push([recognizer, recognizer.state, view]))
    await render(<Text gestureRecognizers={[tap]}>Bookmark</Text>)
    const text = screen.getByText('Bookmark')

    await userEvent.tap(text)

    expect(calls).toEqual([[tap, GestureRecognizerState.Ended, text.refValue]])
    expect(tap.state).toBe(GestureRecognizerState.Possible)
  })

  test('updates the screen', async () => {
    function Bookmark() {
      const [saved, setSaved] = useState(false)
      const tap = useMemo(() => createTap(() => setSaved((previous) => !previous)), [])
      return <Text gestureRecognizers={[tap]}>{saved ? 'Remove bookmark' : 'Bookmark note'}</Text>
    }
    await render(<Bookmark />)

    await userEvent.tap(screen.getByText('Bookmark note'))
    expect(screen.getByText('Remove bookmark')).toBeOnTheScreen()
  })

  test('reaches recognizers on ancestors, deepest first', async () => {
    const log: string[] = []
    await render(
      <View gestureRecognizers={[createTap(() => log.push('outer'))]}>
        <View gestureRecognizers={[createTap(() => log.push('inner'))]}>
          <Text>Inner</Text>
        </View>
        <Text>Outer</Text>
      </View>,
    )

    await userEvent.tap(screen.getByText('Inner'))
    await userEvent.tap(screen.getByText('Outer'))
    expect(log).toEqual(['inner', 'outer'])
  })

  test('skips disabled recognizers and ones that refuse to begin', async () => {
    const log: string[] = []
    const disabled = createTap(() => log.push('disabled'))
    disabled.isEnabled = false
    const refusing = createTap(() => log.push('refusing'))
    refusing.gestureRecognizerShouldBegin = () => false
    await render(
      <View gestureRecognizers={[createTap(() => log.push('outer'))]}>
        <View gestureRecognizers={[disabled, refusing]}>
          <Text>Tap me</Text>
        </View>
      </View>,
    )

    await userEvent.tap(screen.getByText('Tap me'))
    expect(log).toEqual(['outer'])
  })

  test('does nothing when the only recognizer is disabled', async () => {
    const tap = createTap(() => {
      throw new Error('should not run')
    })
    tap.isEnabled = false
    await render(<Text gestureRecognizers={[tap]}>Disabled</Text>)

    await userEvent.tap(screen.getByText('Disabled'))
  })

  test('isUserInteractionEnabled={false} blocks the view and its subtree', async () => {
    const log: string[] = []
    await render(
      <View gestureRecognizers={[createTap(() => log.push('outer'))]}>
        <View
          isUserInteractionEnabled={false}
          gestureRecognizers={[createTap(() => log.push('blocked'))]}
        >
          <Text gestureRecognizers={[createTap(() => log.push('child'))]}>Child</Text>
        </View>
      </View>,
    )

    // The touch passes through to the view below the blocked one.
    await userEvent.tap(screen.getByText('Child'))
    expect(log).toEqual(['outer'])
  })

  test('runs a long press that needs no hold, as NitroUI pressables do', async () => {
    const states: GestureRecognizerState[] = []
    const press = createLongPress(0, (recognizer) => states.push(recognizer.state))
    await render(<Text gestureRecognizers={[press]}>Card</Text>)

    await userEvent.tap(screen.getByText('Card'))
    expect(states).toEqual([GestureRecognizerState.Began, GestureRecognizerState.Ended])
  })

  test('ignores double taps and long presses that need a hold', async () => {
    const doubleTap = createTap(() => {
      throw new Error('should not run')
    })
    doubleTap.numberOfTapsRequired = 2
    const longPress = createLongPress(0.5, () => {
      throw new Error('should not run')
    })
    await render(<Text gestureRecognizers={[doubleTap, longPress]}>Card</Text>)

    await expect(userEvent.tap(screen.getByText('Card'))).rejects.toThrow(
      'tap() found no TapGestureRecognizer it could trigger on the "Text" element or its ancestors.',
    )
  })

  test('finds recognizers attached through a ref', async () => {
    let taps = 0
    function RefGesture() {
      const ref = useRef<ViewRef>(null)
      useEffect(() => {
        ref.current!.setGestureRecognizers([createTap(() => taps++)])
      }, [])
      return (
        <View ref={ref}>
          <Text>Tap me</Text>
        </View>
      )
    }
    await render(<RefGesture />)

    await userEvent.tap(screen.getByText('Tap me'))
    expect(taps).toBe(1)
  })

  test("doesn't wait for a promise the handler returns", async () => {
    let finish = () => {}
    const tap = createTap((() => new Promise<void>((resolve) => (finish = resolve))) as never)
    await render(<Text gestureRecognizers={[tap]}>Submit</Text>)

    // Would never resolve if `tap()` waited for the handler's promise.
    await userEvent.tap(screen.getByText('Submit'))
    finish()
  })

  test('throws when nothing could receive the tap', async () => {
    await render(<Text>Plain</Text>)
    await expect(userEvent.tap(screen.getByText('Plain'))).rejects.toThrow(
      'tap() found no TapGestureRecognizer it could trigger on the "Text" element or its ancestors.',
    )
  })
})

describe('longPress', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  test('begins after minimumPressDuration and ends on release', async () => {
    const start = Date.now()
    const log: [GestureRecognizerState, number][] = []
    const press = createLongPress(0.5, (recognizer) =>
      log.push([recognizer.state, Date.now() - start]),
    )
    await render(<Text gestureRecognizers={[press]}>Hold</Text>)

    await userEvent.longPress(screen.getByText('Hold'))
    expect(log).toEqual([
      [GestureRecognizerState.Began, 500],
      [GestureRecognizerState.Ended, 500],
    ])
  })

  test('holds for `duration`', async () => {
    const start = Date.now()
    const log: [GestureRecognizerState, number][] = []
    const press = createLongPress(0.5, (recognizer) =>
      log.push([recognizer.state, Date.now() - start]),
    )
    await render(<Text gestureRecognizers={[press]}>Hold</Text>)

    await userEvent.longPress(screen.getByText('Hold'), { duration: 800 })
    expect(log).toEqual([
      [GestureRecognizerState.Began, 500],
      [GestureRecognizerState.Ended, 800],
    ])
  })

  test('runs app timers that come due while holding', async () => {
    function HoldToConfirm() {
      const [confirmed, setConfirmed] = useState(false)
      const press = useMemo(
        () =>
          createLongPress(0.1, ({ state }) => {
            if (state === GestureRecognizerState.Began) setTimeout(() => setConfirmed(true), 1000)
          }),
        [],
      )
      return <Text gestureRecognizers={[press]}>{confirmed ? 'Confirmed' : 'Hold to confirm'}</Text>
    }
    await render(<HoldToConfirm />)

    await userEvent.longPress(screen.getByText('Hold to confirm'), { duration: 1500 })
    expect(screen.getByText('Confirmed')).toBeOnTheScreen()
  })

  test('does nothing when the hold is too short', async () => {
    const press = createLongPress(0.5, () => {
      throw new Error('should not run')
    })
    await render(<Text gestureRecognizers={[press]}>Hold</Text>)

    await userEvent.longPress(screen.getByText('Hold'), { duration: 200 })
  })
})

test('longPress waits in real time without fake timers', async () => {
  const states: GestureRecognizerState[] = []
  const press = createLongPress(0.02, (recognizer) => states.push(recognizer.state))
  await render(<Text gestureRecognizers={[press]}>Hold</Text>)

  await userEvent.longPress(screen.getByText('Hold'))
  expect(states).toEqual([GestureRecognizerState.Began, GestureRecognizerState.Ended])
})

describe('pan', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  test('reports each move with its translation and velocity', async () => {
    const log: unknown[] = []
    const recognizer = new PanGestureRecognizer()
    recognizer.onPan = (pan, view) =>
      log.push([pan.state, pan.translation(view), pan.velocity(view)])
    await render(<View gestureRecognizers={[recognizer]} />)

    await userEvent.pan(screen.root!, { translation: { x: 100, y: -50 }, steps: 2, duration: 200 })

    const velocity = { x: 500, y: -250 }
    expect(log).toEqual([
      [GestureRecognizerState.Began, { x: 50, y: -25 }, velocity],
      [GestureRecognizerState.Changed, { x: 100, y: -50 }, velocity],
      [GestureRecognizerState.Ended, { x: 100, y: -50 }, velocity],
    ])
    expect(recognizer.state).toBe(GestureRecognizerState.Possible)
    expect(recognizer.translation(screen.root!.refValue as never)).toEqual({ x: 0, y: 0 })
  })

  test('moves a view that follows the finger', async () => {
    function Draggable() {
      const [offset, setOffset] = useState(0)
      const pan = useMemo(() => {
        const recognizer = new PanGestureRecognizer()
        recognizer.onPan = (pan, view) => setOffset(pan.translation(view).x)
        return recognizer
      }, [])
      return (
        <View gestureRecognizers={[pan]}>
          <Text>{`Offset: ${offset}`}</Text>
        </View>
      )
    }
    await render(<Draggable />)

    await userEvent.pan(screen.getByText('Offset: 0'), { translation: { x: 120, y: 0 } })
    expect(screen.getByText('Offset: 120')).toBeOnTheScreen()
  })

  test('rejects invalid steps', async () => {
    await render(<View gestureRecognizers={[new PanGestureRecognizer()]} />)
    await expect(
      userEvent.pan(screen.root!, { translation: { x: 1, y: 0 }, steps: 0 }),
    ).rejects.toThrow('pan() needs `steps` to be a positive integer, got: 0')
  })
})
