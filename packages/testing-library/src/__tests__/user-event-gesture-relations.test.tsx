import {
  GestureRecognizerState,
  LongPressGestureRecognizer,
  PanGestureRecognizer,
  ScrollView,
  ScrollViewContent,
  type ScrollViewRef,
  TapGestureRecognizer,
  Text,
  View,
} from 'nitro-ui-renderer'
import { createRef, useState } from 'react'

import { render, screen, userEvent } from '..'

// The relation and tap expectations follow NitroUI's own
// `GestureRelationsTest` on Android, which copies UIKit's rules. That test has
// no long-press cases: the press expectations follow NitroUI's Android
// recognizers instead, where a long press with no hold begins on touch down
// and a tap recognizes on touch up.

function createTap(log: string[], name: string, numberOfTapsRequired = 1) {
  const recognizer = new TapGestureRecognizer()
  recognizer.numberOfTapsRequired = numberOfTapsRequired
  recognizer.onTap = () => log.push(name)
  return recognizer
}

function createPress(log: string[], name: string) {
  const recognizer = new LongPressGestureRecognizer()
  recognizer.minimumPressDuration = 0
  recognizer.onLongPress = ({ state }) => log.push(`${name}:${GestureRecognizerState[state]}`)
  return recognizer
}

async function renderNested(
  outer: TapGestureRecognizer | LongPressGestureRecognizer,
  inner: TapGestureRecognizer | LongPressGestureRecognizer,
) {
  await render(
    <View gestureRecognizers={[outer]}>
      <View gestureRecognizers={[inner]}>
        <Text>Tap me</Text>
      </View>
    </View>,
  )
}

test("a view's tap wins over its ancestor's tap", async () => {
  const log: string[] = []
  await renderNested(createTap(log, 'outer'), createTap(log, 'inner'))

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['inner'])
})

test('taps that recognize simultaneously both run, innermost first', async () => {
  const log: string[] = []
  const outer = createTap(log, 'outer')
  outer.shouldRecognizeSimultaneouslyWith = () => true
  await renderNested(outer, createTap(log, 'inner'))

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['inner', 'outer'])
})

test('a tap that requires its ancestor to fail loses to it', async () => {
  const log: string[] = []
  const outer = createTap(log, 'outer')
  const inner = createTap(log, 'inner')
  inner.shouldRequireFailureOf = (_inner, other) => other === outer
  await renderNested(outer, inner)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['outer'])
})

test('shouldBeRequiredToFailBy makes the other tap wait, from the other side', async () => {
  const log: string[] = []
  const outer = createTap(log, 'outer')
  const inner = createTap(log, 'inner')
  outer.shouldBeRequiredToFailBy = (_outer, other) => other === inner
  await renderNested(outer, inner)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['outer'])
})

test('a waiting tap recognizes when the tap it waits for refuses to begin', async () => {
  const log: string[] = []
  const outer = createTap(log, 'outer')
  outer.gestureRecognizerShouldBegin = () => false
  const inner = createTap(log, 'inner')
  inner.shouldRequireFailureOf = () => true
  await renderNested(outer, inner)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['inner'])
})

test('a single tap waiting for a double tap recognizes once the double tap fails', async () => {
  const log: string[] = []
  const double = createTap(log, 'double', 2)
  const single = createTap(log, 'single')
  single.shouldRequireFailureOf = (_single, other) => other === double
  await render(<Text gestureRecognizers={[single, double]}>Tap me</Text>)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['single'])
})

test("a tap doesn't fail a double tap, which keeps waiting for its second tap", async () => {
  const log: string[] = []
  const double = createTap(log, 'double', 2)
  const states: GestureRecognizerState[] = []
  const single = createTap(log, 'single')
  single.onTap = () => states.push(double.state)
  await render(<Text gestureRecognizers={[single, double]}>Tap me</Text>)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(states).toEqual([GestureRecognizerState.Possible])
})

test("an ancestor's press begins on touch down, so it wins over a view's tap", async () => {
  const log: string[] = []
  await renderNested(createPress(log, 'outer'), createTap(log, 'inner'))

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['outer:Began', 'outer:Ended'])
})

test('a press on the same view wins over a tap listed before it', async () => {
  const log: string[] = []
  await render(
    <Text gestureRecognizers={[createTap(log, 'tap'), createPress(log, 'press')]}>Tap me</Text>,
  )

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['press:Began', 'press:Ended'])
})

test('a press and a tap that recognize simultaneously both run', async () => {
  const log: string[] = []
  const outer = createPress(log, 'outer')
  outer.shouldRecognizeSimultaneouslyWith = () => true
  await renderNested(outer, createTap(log, 'inner'))

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['outer:Began', 'inner', 'outer:Ended'])
})

test("a view's press wins over its ancestor's press", async () => {
  const log: string[] = []
  await renderNested(createPress(log, 'outer'), createPress(log, 'inner'))

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['inner:Began', 'inner:Ended'])
})

test("relations are asked with the scroll view's pan, which fails when the tap ends", async () => {
  const log: string[] = []
  const others: unknown[] = []
  const ref = createRef<ScrollViewRef>()
  const tap = createTap(log, 'tap')
  tap.shouldRequireFailureOf = (_tap, other) => {
    others.push(other)
    return other === ref.current!.panGestureRecognizer
  }
  await render(
    <ScrollView ref={ref}>
      <ScrollViewContent>
        <Text gestureRecognizers={[tap]}>Tap me</Text>
      </ScrollViewContent>
    </ScrollView>,
  )

  await userEvent.tap(screen.getByText('Tap me'))

  expect(others).toEqual([ref.current!.panGestureRecognizer])
  expect(log).toEqual(['tap'])
})

test('a pan the finger touches fails when the tap ends, so a tap waiting for it runs', async () => {
  const log: string[] = []
  const pan = new PanGestureRecognizer()
  pan.onPan = () => log.push('pan')
  const tap = createTap(log, 'tap')
  tap.shouldRequireFailureOf = (_tap, other) => other === pan
  await render(
    <View gestureRecognizers={[pan]}>
      <Text gestureRecognizers={[tap]}>Tap me</Text>
    </View>,
  )

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['tap'])
})

test("a press waiting for its ancestor's pan begins and ends once the pan fails", async () => {
  const log: string[] = []
  const pan = new PanGestureRecognizer()
  const press = createPress(log, 'press')
  press.shouldRequireFailureOf = (_press, other) => other === pan
  await render(
    <View gestureRecognizers={[pan]}>
      <Text gestureRecognizers={[press]}>Tap me</Text>
    </View>,
  )

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['press:Began', 'press:Ended'])
})

test("a press waiting for a view's pan begins and ends once the pan fails", async () => {
  const log: string[] = []
  const pan = new PanGestureRecognizer()
  const press = createPress(log, 'press')
  press.shouldRequireFailureOf = (_press, other) => other === pan
  await render(
    <View gestureRecognizers={[press]}>
      <Text gestureRecognizers={[pan]}>Tap me</Text>
    </View>,
  )

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['press:Began', 'press:Ended'])
})

test('a press waiting for a double tap begins and ends once the double tap fails', async () => {
  const log: string[] = []
  const double = createTap(log, 'double', 2)
  const press = createPress(log, 'press')
  press.shouldRequireFailureOf = (_press, other) => other === double
  await render(<Text gestureRecognizers={[press, double]}>Tap me</Text>)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['press:Began', 'press:Ended'])
})

test('disabled recognizers take no part in relations', async () => {
  const log: string[] = []
  const outer = createTap(log, 'outer')
  outer.isEnabled = false
  const inner = createTap(log, 'inner')
  inner.shouldRequireFailureOf = () => true
  await renderNested(outer, inner)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['inner'])
})

test("a tap that a press's handler disables during the touch doesn't recognize", async () => {
  const log: string[] = []
  const outer = createPress(log, 'outer')
  outer.shouldRecognizeSimultaneouslyWith = () => true
  const inner = createTap(log, 'inner')
  const onLongPress = outer.onLongPress
  outer.onLongPress = (event, view) => {
    onLongPress?.(event, view)
    inner.isEnabled = false
  }
  await renderNested(outer, inner)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['outer:Began', 'outer:Ended'])
})

test("a tap on a view that a press's handler unmounts during the touch doesn't recognize", async () => {
  const log: string[] = []
  const inner = createTap(log, 'inner')

  function Screen() {
    const [shown, setShown] = useState(true)
    const outer = useState(() => {
      const press = createPress(log, 'outer')
      press.shouldRecognizeSimultaneouslyWith = () => true
      const onLongPress = press.onLongPress
      press.onLongPress = (event, view) => {
        onLongPress?.(event, view)
        if (event.state === GestureRecognizerState.Began) setShown(false)
      }
      return press
    })[0]

    return (
      <View gestureRecognizers={[outer]}>
        {shown ? (
          <View gestureRecognizers={[inner]}>
            <Text>Tap me</Text>
          </View>
        ) : null}
      </View>
    )
  }

  await render(<Screen />)
  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['outer:Began', 'outer:Ended'])
  expect(screen.queryByText('Tap me')).not.toBeInTheViewTree()
})

test("a tap that a press's handler disposes during the touch doesn't recognize", async () => {
  const log: string[] = []
  const outer = createPress(log, 'outer')
  outer.shouldRecognizeSimultaneouslyWith = () => true
  const inner = createTap(log, 'inner')
  const onLongPress = outer.onLongPress
  outer.onLongPress = (event, view) => {
    onLongPress?.(event, view)
    inner.dispose()
  }
  await renderNested(outer, inner)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['outer:Began', 'outer:Ended'])
})

test("a press whose own view its handler unmounts is cancelled, so it doesn't end", async () => {
  const log: string[] = []

  function Screen() {
    const [shown, setShown] = useState(true)
    const [inner] = useState(() => {
      const press = createPress(log, 'inner')
      const onLongPress = press.onLongPress
      press.onLongPress = (event, view) => {
        onLongPress?.(event, view)
        if (event.state === GestureRecognizerState.Began) setShown(false)
      }
      return press
    })

    return shown ? (
      <View gestureRecognizers={[inner]}>
        <Text>Tap me</Text>
      </View>
    ) : null
  }

  await render(<Screen />)
  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['inner:Began'])
})

test('a press that its own handler disables after it begins is cancelled', async () => {
  const log: string[] = []
  const press = createPress(log, 'press')
  const onLongPress = press.onLongPress
  press.onLongPress = (event, view) => {
    onLongPress?.(event, view)
    press.isEnabled = false
  }
  await render(<Text gestureRecognizers={[press]}>Tap me</Text>)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['press:Began', 'press:Cancelled'])
})

test('a press that a handler disposes after it begins is cancelled', async () => {
  const log: string[] = []
  const press = createPress(log, 'press')
  const onLongPress = press.onLongPress
  press.onLongPress = (event, view) => {
    onLongPress?.(event, view)
    if (event.state === GestureRecognizerState.Began) press.dispose()
  }
  await render(<Text gestureRecognizers={[press]}>Tap me</Text>)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['press:Began', 'press:Cancelled'])
})

test('taps that wait for each other never recognize', async () => {
  const log: string[] = []
  const outer = createTap(log, 'outer')
  outer.shouldRequireFailureOf = () => true
  const inner = createTap(log, 'inner')
  inner.shouldRequireFailureOf = () => true
  await renderNested(outer, inner)

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual([])
})

test('each relation is asked once per pair in a tap', async () => {
  const log: string[] = []
  let asked = 0
  const outer = createTap(log, 'outer')
  outer.shouldRecognizeSimultaneouslyWith = () => {
    asked++
    return true
  }
  await renderNested(outer, createTap(log, 'inner'))

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['inner', 'outer'])
  expect(asked).toBe(1)
})

test('recognizer states are back to Possible after the tap', async () => {
  const log: string[] = []
  const outer = createTap(log, 'outer')
  const inner = createTap(log, 'inner')
  await renderNested(outer, inner)

  await userEvent.tap(screen.getByText('Tap me'))

  expect([outer.state, inner.state]).toEqual([
    GestureRecognizerState.Possible,
    GestureRecognizerState.Possible,
  ])
})

test('a tap waiting for a double tap is cancelled when a touch-up handler disables it', async () => {
  const log: string[] = []
  const double = createTap(log, 'double', 2)
  const inner = createTap(log, 'inner')
  inner.shouldRequireFailureOf = (_inner, other) => other === double
  const outer = createTap(log, 'outer')
  outer.shouldRecognizeSimultaneouslyWith = () => true
  outer.onTap = () => {
    log.push('outer')
    inner.isEnabled = false
  }
  await render(
    <View gestureRecognizers={[outer]}>
      <Text gestureRecognizers={[inner, double]}>Tap me</Text>
    </View>,
  )

  await userEvent.tap(screen.getByText('Tap me'))

  expect(log).toEqual(['outer'])
})
