import {
  AnimationCurve,
  ScrollView,
  ScrollViewContent,
  type ScrollViewRef,
  TextInput,
  type TextInputRef,
  View,
  type ViewRef,
} from 'nitro-ui-renderer'
import { createRef, useEffect, useRef } from 'react'

import { MockTextInputRef } from '../helpers/mock-text-input-ref'
import { device, render, screen } from '..'

test('View refs accept native calls, as on a device', async () => {
  const ref = createRef<ViewRef>()
  await render(<View ref={ref} />)

  expect(() => {
    ref.current!.setScale(0.5, 0.5, 1)
    ref.current!.animate(0.2, AnimationCurve.Linear, () => {}).startAnimation()
  }).not.toThrow()
  expect(screen.root!.refValue).toBe(ref.current)
})

test('refs work in effects, e.g. animating on mount', async () => {
  function FadeIn() {
    const ref = useRef<ViewRef>(null)
    useEffect(() => {
      ref.current!.animate(0.3, AnimationCurve.Linear, () => {}).startAnimation()
    }, [])
    return <View ref={ref} />
  }

  await expect(render(<FadeIn />)).resolves.toBeDefined()
})

test('TextInput refs get a mock native input', async () => {
  const ref = createRef<TextInputRef>()
  await render(<TextInput ref={ref} placeholder="Name" defaultValue="Ada" />)
  const input = screen.getByPlaceholderText('Name')

  expect(ref.current).toBeInstanceOf(MockTextInputRef)
  expect(input.refValue).toBe(ref.current)
  expect(ref.current!.text).toBe('Ada')

  ref.current!.setText('Grace')
  expect(ref.current!.text).toBe('Grace')
  expect(screen.getByDisplayValue('Grace')).toBe(input)
})

test('the ref value is stable across rerenders', async () => {
  await render(<TextInput placeholder="A" />)
  const before = screen.getByPlaceholderText('A').refValue

  await screen.rerender(<TextInput placeholder="A" defaultValue="ignored" />)
  expect(screen.getByPlaceholderText('A').refValue).toBe(before)
  // `defaultValue` only applies on mount.
  expect(screen.queryByDisplayValue('ignored')).not.toBeInTheViewTree()
})

test('every view reports the window as its frame, since no layout runs', async () => {
  const viewRef = createRef<ViewRef>()
  const inputRef = createRef<TextInputRef>()
  const scrollRef = createRef<ScrollViewRef>()
  await render(
    <View ref={viewRef} layout={{ width: 100 }}>
      <TextInput ref={inputRef} />
      <ScrollView ref={scrollRef} />
    </View>,
  )
  const views = [viewRef.current!, inputRef.current!, scrollRef.current!]

  for (const view of views) {
    expect(view.getFrame()).toEqual({ x: 0, y: 0, width: 402, height: 874 })
  }

  await device.setSize({ width: 874, height: 402 })
  for (const view of views) {
    expect(view.getFrameInWindow()).toEqual({ x: 0, y: 0, width: 874, height: 402 })
  }
})

test('ScrollView refs keep one pan gesture recognizer, for gesture relations', async () => {
  const ref = createRef<ScrollViewRef>()
  await render(<ScrollView ref={ref} />)

  const pan = ref.current!.panGestureRecognizer
  pan.isEnabled = false

  expect(ref.current!.panGestureRecognizer).toBe(pan)
  expect(pan.isEnabled).toBe(false)
})

test("a ScrollView's pan gesture recognizer can't be attached to a view", async () => {
  const scrollRef = createRef<ScrollViewRef>()
  const viewRef = createRef<ViewRef>()
  const inputRef = createRef<TextInputRef>()
  await render(
    <ScrollView ref={scrollRef}>
      <ScrollViewContent>
        <View ref={viewRef} />
        <TextInput ref={inputRef} />
      </ScrollViewContent>
    </ScrollView>,
  )
  const pan = scrollRef.current!.panGestureRecognizer

  expect(() => viewRef.current!.setGestureRecognizers([pan])).toThrow(
    "A scroll view's panGestureRecognizer cannot be attached to a view.",
  )
  expect(() => scrollRef.current!.setGestureRecognizers([pan])).toThrow(
    "A scroll view's panGestureRecognizer cannot be attached to a view.",
  )
  expect(() => inputRef.current!.setGestureRecognizers([pan])).toThrow(
    "A scroll view's panGestureRecognizer cannot be attached to a view.",
  )
})

test("NitroUI's own TextInput checks run", async () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})
  await render(<TextInput placeholder="Note" />)

  await expect(screen.rerender(<TextInput placeholder="Note" multiline />)).rejects.toThrow(
    'Changing TextInput.multiline requires a new React key.',
  )
  consoleError.mockRestore()
})
