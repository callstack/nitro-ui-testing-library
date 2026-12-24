import { ScrollView, ScrollViewContent, type ScrollViewRef, Text, View } from 'nitro-ui-renderer'
import { createRef, useState } from 'react'

import { render, screen, userEvent } from '..'

test('scrolls through intermediate offsets and starts the next drag where it stopped', async () => {
  const offsets: number[] = []
  await render(<ScrollView onScroll={({ contentOffset }) => offsets.push(contentOffset.y)} />)
  const view = screen.root!

  await userEvent.scrollTo(view, { y: 120 })

  expect(offsets).toEqual([40, 80, 120])

  offsets.length = 0
  await userEvent.scrollTo(view, { y: 120 })
  expect(offsets).toEqual([])

  await userEvent.scrollTo(view, { y: 60 })
  expect(offsets.some((y) => y > 60 && y < 120)).toBe(true)
  expect(offsets.at(-1)).toBe(60)
})

test('uses the requested number of steps including the target', async () => {
  const offsets: number[] = []
  await render(<ScrollView onScroll={({ contentOffset }) => offsets.push(contentOffset.y)} />)
  const view = screen.root!

  await userEvent.scrollTo(view, { y: 100, steps: 4 })
  expect(offsets).toEqual([25, 50, 75, 100])

  offsets.length = 0
  await userEvent.scrollTo(view, { y: 0, steps: 1 })
  expect(offsets).toEqual([0])
})

test('rejects invalid step counts before scrolling', async () => {
  const onScroll = jest.fn()
  await render(<ScrollView onScroll={onScroll} />)

  for (const steps of [0, -1, 1.5, Number.POSITIVE_INFINITY, Number.NaN]) {
    await expect(userEvent.scrollTo(screen.root!, { y: 100, steps })).rejects.toThrow(
      'scrollTo() expects steps to be a positive safe integer.',
    )
  }

  expect(onScroll).not.toHaveBeenCalled()
})

test('scrolls horizontally from the current offset and keeps the vertical position', async () => {
  const onScroll = jest.fn()
  await render(<ScrollView onScroll={onScroll} />)
  const view = screen.root!
  await userEvent.scrollTo(view, { y: 10 })

  await userEvent.scrollTo(view, { x: 30 })

  expect(onScroll).toHaveBeenLastCalledWith({ contentOffset: { x: 30, y: 10 } })
})

test('updates the screen through ScrollView onScroll', async () => {
  function Position() {
    const [label, setLabel] = useState('')
    return (
      <ScrollView onScroll={({ contentOffset: { x, y } }) => setLabel(`${x}, ${y}`)}>
        <ScrollViewContent>
          <Text>{label}</Text>
        </ScrollViewContent>
      </ScrollView>
    )
  }

  await render(<Position />)

  await userEvent.scrollTo(screen.root!, { y: -12 })

  expect(screen.getByText('0, -12')).toBeInTheViewTree()
})

test('uses the latest scroll handler', async () => {
  const first = jest.fn()
  const second = jest.fn()
  await render(<ScrollView onScroll={first} />)

  await screen.rerender(<ScrollView onScroll={second} />)
  await userEvent.scrollTo(screen.root!, { y: 10 })

  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenLastCalledWith({ contentOffset: { x: 0, y: 10 } })
})

test('does nothing when touches are blocked', async () => {
  const onScroll = jest.fn()
  await render(
    <View isUserInteractionEnabled={false}>
      <ScrollView onScroll={onScroll}>
        <ScrollViewContent>
          <Text>Scroll content</Text>
        </ScrollViewContent>
      </ScrollView>
    </View>,
  )

  await userEvent.scrollTo(screen.getByText('Scroll content').parent!.parent!, { y: 10 })

  expect(onScroll).not.toHaveBeenCalled()
})

test('does nothing while the ScrollView pan gesture recognizer is disabled', async () => {
  const offsets: number[] = []
  const ref = createRef<ScrollViewRef>()
  await render(
    <ScrollView ref={ref} onScroll={({ contentOffset }) => offsets.push(contentOffset.y)} />,
  )
  const pan = ref.current!.panGestureRecognizer

  pan.isEnabled = false
  await userEvent.scrollTo(screen.root!, { y: 120 })
  expect(offsets).toEqual([])

  pan.isEnabled = true
  await userEvent.scrollTo(screen.root!, { y: 120 })
  expect(offsets).toEqual([40, 80, 120])
})

test('stops scrolling when the pan gesture recognizer is disabled mid-drag', async () => {
  const offsets: number[] = []
  const ref = createRef<ScrollViewRef>()
  await render(
    <ScrollView
      ref={ref}
      onScroll={({ contentOffset }) => {
        offsets.push(contentOffset.y)
        ref.current!.panGestureRecognizer.isEnabled = false
      }}
    />,
  )

  await userEvent.scrollTo(screen.root!, { y: 120 })

  expect(offsets).toEqual([40])
})

test('does nothing once the ScrollView pan gesture recognizer is disposed', async () => {
  const offsets: number[] = []
  const ref = createRef<ScrollViewRef>()
  await render(
    <ScrollView ref={ref} onScroll={({ contentOffset }) => offsets.push(contentOffset.y)} />,
  )

  ref.current!.panGestureRecognizer.dispose()
  await userEvent.scrollTo(screen.root!, { y: 120 })

  expect(offsets).toEqual([])
})

test("does nothing when the pan's gestureRecognizerShouldBegin returns false", async () => {
  const offsets: number[] = []
  const ref = createRef<ScrollViewRef>()
  await render(
    <ScrollView ref={ref} onScroll={({ contentOffset }) => offsets.push(contentOffset.y)} />,
  )
  const pan = ref.current!.panGestureRecognizer as ScrollViewRef['panGestureRecognizer'] & {
    gestureRecognizerShouldBegin?: (recognizer: unknown, view: unknown) => boolean
  }

  let allow = false
  const seen: unknown[] = []
  pan.gestureRecognizerShouldBegin = (recognizer, view) => {
    seen.push(recognizer === pan, view === ref.current)
    return allow
  }

  await userEvent.scrollTo(screen.root!, { y: 120 })
  expect(offsets).toEqual([])

  allow = true
  await userEvent.scrollTo(screen.root!, { y: 120 })
  expect(offsets).toEqual([40, 80, 120])
  expect(seen).toEqual([true, true, true, true])
})

test('throws for elements other than List and ScrollView', async () => {
  await render(<Text>Plain text</Text>)

  await expect(userEvent.scrollTo(screen.getByText('Plain text'), { y: 10 })).rejects.toThrow(
    'scrollTo() works only with List and ScrollView elements, got: Text',
  )
})

test('requires exactly one finite offset before scrolling', async () => {
  const onScroll = jest.fn()
  await render(<ScrollView onScroll={onScroll} />)

  const invalidOptions = [
    {},
    { x: 1, y: 2 },
    { y: Number.NaN },
    { x: Number.POSITIVE_INFINITY },
    { y: Number.NEGATIVE_INFINITY },
  ]
  for (const options of invalidOptions) {
    await expect(userEvent.scrollTo(screen.root!, options as never)).rejects.toThrow(
      'scrollTo() expects exactly one finite offset, x or y.',
    )
  }

  expect(onScroll).not.toHaveBeenCalled()
})

test('stops scrolling when the ScrollView unmounts mid-drag', async () => {
  const offsets: number[] = []
  function Screen() {
    const [visible, setVisible] = useState(true)
    return visible ? (
      <ScrollView
        onScroll={({ contentOffset }) => {
          offsets.push(contentOffset.y)
          setVisible(false)
        }}
      />
    ) : null
  }

  await render(<Screen />)
  const view = screen.root!.refValue as { testOnly_emitScroll(event: unknown): void }
  const emitScroll = view.testOnly_emitScroll
  let emitCount = 0
  view.testOnly_emitScroll = (event) => {
    emitCount++
    emitScroll.call(view, event)
  }

  await userEvent.scrollTo(screen.root!, { y: 120 })

  expect(offsets).toEqual([40])
  expect(emitCount).toBe(1)
})

test('throws for a ScrollView that is no longer mounted', async () => {
  const onScroll = jest.fn()
  const { unmount } = await render(<ScrollView onScroll={onScroll} />)
  const view = screen.root!
  await unmount()

  await expect(userEvent.scrollTo(view, { y: 10 })).rejects.toThrow(
    'scrollTo() could not find a mounted native ListView or ScrollView.',
  )
  expect(onScroll).not.toHaveBeenCalled()
})

test('throws for a ScrollView inside a detached subtree', async () => {
  const onScroll = jest.fn()
  await render(
    <View>
      <ScrollView onScroll={onScroll} />
    </View>,
  )
  const view = screen.root!.children[0] as import('test-renderer').TestInstance
  await screen.rerender(<Text>Removed</Text>)

  await expect(userEvent.scrollTo(view, { y: 10 })).rejects.toThrow(
    'scrollTo() could not find a mounted native ListView or ScrollView.',
  )
  expect(onScroll).not.toHaveBeenCalled()
})
