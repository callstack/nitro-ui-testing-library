import { AnimationCurve, TextInput, type TextInputRef, View, type ViewRef } from 'nitro-ui-renderer'
import { createRef, useEffect, useRef } from 'react'

import { MockTextInputRef } from '../helpers/mock-text-input-ref'
import { findHost } from '../../test/find-host'
import { render, screen } from '..'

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
  const input = findHost(screen.container, 'TextInput')

  expect(ref.current).toBeInstanceOf(MockTextInputRef)
  expect(input.refValue).toBe(ref.current)
  expect(ref.current!.text).toBe('Ada')

  ref.current!.setText('Grace')
  expect(ref.current!.text).toBe('Grace')
})

test('the ref value is stable across rerenders', async () => {
  await render(<TextInput placeholder="A" />)
  const before = findHost(screen.container, 'TextInput').refValue

  await screen.rerender(<TextInput placeholder="A" defaultValue="ignored" />)
  const input = findHost(screen.container, 'TextInput')
  expect(input.refValue).toBe(before)
  // `defaultValue` only applies on mount.
  expect((input.refValue as MockTextInputRef).text).toBe('')
})

test("NitroUI's own TextInput checks run", async () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})
  await render(<TextInput placeholder="Note" />)

  await expect(screen.rerender(<TextInput placeholder="Note" multiline />)).rejects.toThrow(
    'Changing TextInput.multiline requires a new React key.',
  )
  consoleError.mockRestore()
})
