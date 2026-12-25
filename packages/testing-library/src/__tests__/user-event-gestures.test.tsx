import {
  GestureRecognizerState,
  LongPressGestureRecognizer,
  TapGestureRecognizer,
  Text,
  View,
  type ViewRef,
} from 'nitro-ui-renderer'
import { createRef, useEffect, useMemo, useRef, useState } from 'react'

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

  test('touches the center of the window, which is inside every view', async () => {
    const locations: unknown[] = []
    const outer = createRef<ViewRef>()
    const tap = createTap((recognizer, view) => {
      locations.push(recognizer.location(view), recognizer.location(outer.current!))
    })
    await render(
      <View ref={outer}>
        <Text gestureRecognizers={[tap]}>Seek</Text>
      </View>,
    )

    await userEvent.tap(screen.getByText('Seek'))

    expect(locations).toEqual([
      { x: 201, y: 437 },
      { x: 201, y: 437 },
    ])
  })

  test("runs a press that checks it's released inside its view, as NitroUI's docs suggest", async () => {
    const onPress = jest.fn()
    const press = createLongPress(0, (recognizer, view) => {
      if (recognizer.state !== GestureRecognizerState.Ended) return
      const { x, y } = recognizer.location(view)
      const { width, height } = view.getFrame()
      if (x >= 0 && x < width && y >= 0 && y < height) onPress()
    })
    await render(<Text gestureRecognizers={[press]}>Save</Text>)

    await userEvent.tap(screen.getByText('Save'))

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test('updates the screen', async () => {
    function Bookmark() {
      const [saved, setSaved] = useState(false)
      const tap = useMemo(() => createTap(() => setSaved((previous) => !previous)), [])
      return <Text gestureRecognizers={[tap]}>{saved ? 'Remove bookmark' : 'Bookmark note'}</Text>
    }

    await render(<Bookmark />)

    await userEvent.tap(screen.getByText('Bookmark note'))
    expect(screen.getByText('Remove bookmark')).toBeInTheViewTree()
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
    const log: string[] = []
    const tap = createTap(() => log.push('disabled'))
    tap.isEnabled = false
    await render(<Text gestureRecognizers={[tap]}>Disabled</Text>)

    await userEvent.tap(screen.getByText('Disabled'))
    expect(log).toEqual([])
  })

  test('skips disposed recognizers, which are detached from their view', async () => {
    const log: string[] = []
    const disposed = createTap(() => log.push('disposed'))
    disposed.dispose()
    await render(
      <View gestureRecognizers={[createTap(() => log.push('outer'))]}>
        <Text gestureRecognizers={[disposed]}>Tap me</Text>
      </View>,
    )

    await userEvent.tap(screen.getByText('Tap me'))
    expect(log).toEqual(['outer'])
  })

  test('throws when the only recognizer is disposed', async () => {
    const tap = createTap(() => {})
    tap.dispose()
    await render(<Text gestureRecognizers={[tap]}>Disposed</Text>)

    await expect(userEvent.tap(screen.getByText('Disposed'))).rejects.toThrow(
      'tap() found no TapGestureRecognizer it could trigger on the "Text" element or its ' +
        'ancestors. Some were disposed, which detaches them.',
    )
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
    await expect(userEvent.tap(screen.getByText('Submit'))).resolves.toBeUndefined()
    finish()
  })

  test('throws when nothing could receive the tap', async () => {
    await render(<Text>Plain</Text>)
    await expect(userEvent.tap(screen.getByText('Plain'))).rejects.toThrow(
      'tap() found no TapGestureRecognizer it could trigger on the "Text" element or its ancestors.',
    )
  })
})
