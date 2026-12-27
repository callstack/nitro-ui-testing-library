import { Text, useKeyboardInset, useSafeAreaInsets, useWindowScene, View } from 'nitro-ui-renderer'
import { useEffect, type ReactElement } from 'react'

import { cleanup, render, screen } from '..'

test('renders NitroUI components to host elements', async () => {
  await render(
    <View layout={{ padding: 16 }}>
      <Text fontWeight="bold">Hello</Text>
    </View>,
  )

  expect(screen.root?.type).toBe('View')
  expect(screen.getByText('Hello')).toHaveProp('fontWeight', 'bold')
})

test('returns the same result as screen', async () => {
  const result = await render(<View />)

  expect(result.root).toBe(screen.root)
})

test('rerender updates the tree in place', async () => {
  await render(<Text fontWeight="bold">Before</Text>)
  const text = screen.root

  await screen.rerender(<Text fontWeight="regular">After</Text>)
  expect(screen.root).toBe(text)
  expect(text).toHaveProp('fontWeight', 'regular')
  expect(text).toHaveTextContent('After')
})

test('unmount removes the tree and runs effect cleanups', async () => {
  const onUnmount = jest.fn()
  function Tracked() {
    useEffect(() => onUnmount, [])
    return <View />
  }

  await render(<Tracked />)

  await screen.unmount()
  expect(onUnmount).toHaveBeenCalledTimes(1)
  expect(screen.toJSON()).toBeNull()
  await screen.unmount()
  expect(onUnmount).toHaveBeenCalledTimes(1)
})

test('toJSON returns a single root element on its own', async () => {
  await render(<View style={{ opacity: 0.5 }} />)
  expect(screen.toJSON()).toMatchObject({ type: 'View', props: { style: { opacity: 0.5 } } })

  await screen.rerender(
    <>
      <View />
      <View />
    </>,
  )
  expect(screen.toJSON()?.children).toHaveLength(2)
})

test('toJSON snapshots print as JSX', async () => {
  await render(
    <View layout={{ padding: 16 }}>
      <Text fontWeight="bold">Hello</Text>
    </View>,
  )

  expect(screen.toJSON()).toMatchInlineSnapshot(`
    <View
      layout={
        {
          "padding": 16,
        }
      }
    >
      <Text
        fontWeight="bold"
      >
        Hello
      </Text>
    </View>
  `)
})

test('wrapper renders around the element', async () => {
  function Wrapper({ children }: { children: ReactElement }) {
    return <View style={{ opacity: 0.5 }}>{children}</View>
  }

  await render(<Text>Inside</Text>, { wrapper: Wrapper })

  expect(screen.root?.props.style).toEqual({ opacity: 0.5 })
  expect(screen.root?.children).toEqual([screen.getByText('Inside')])
})

test("root hooks see a portrait iPhone's safe area and no keyboard", async () => {
  const seen: unknown[] = []
  function Insets() {
    seen.push(useSafeAreaInsets(), useKeyboardInset())
    return <View />
  }

  await render(<Insets />)

  expect(seen).toEqual([{ top: 62, right: 0, bottom: 34, left: 0 }, 0])
})

test('useWindowScene sees an active scene that opened with no URLs', async () => {
  const seen: unknown[] = []
  function Scene() {
    const scene = useWindowScene()
    seen.push(scene.activationState, scene.initialURLs)
    scene.addOnOpenURLListener(() => {}).remove()
    return <View />
  }

  await render(<Scene />)

  expect(seen).toEqual(['foreground-active', []])
})

test("one test's changes to the window scene's arrays don't reach the next render", async () => {
  const seen: unknown[] = []
  function Scene() {
    const scene = useWindowScene()
    seen.push([...scene.initialURLs])
    scene.initialURLs.push('app://changed')
    return <View />
  }

  await render(<Scene />)
  await cleanup()
  await render(<Scene />)

  expect(seen).toEqual([[], []])
})

test('cleanup unmounts and resets screen', async () => {
  const onUnmount = jest.fn()
  function Tracked() {
    useEffect(() => onUnmount, [])
    return <View />
  }

  await render(<Tracked />)

  await cleanup()
  expect(onUnmount).toHaveBeenCalledTimes(1)
  expect(() => screen.root).toThrow(
    '`render` function has not been called, cannot access screen.root',
  )
})

describe('automatic cleanup', () => {
  // External fact: Vitest clears mock calls before each test, so a `jest.fn()` would lose the count.
  let unmounts = 0

  test('renders', async () => {
    function Tracked() {
      useEffect(
        () => () => {
          unmounts++
        },
        [],
      )
      return <View />
    }

    await render(<Tracked />)
    expect(unmounts).toBe(0)
  })

  test('unmounted the previous test', () => {
    expect(unmounts).toBe(1)
    expect(() => screen.root).toThrow('`render` function has not been called')
  })
})
