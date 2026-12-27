import {
  Appearance,
  Keyboard,
  Text,
  TextInput,
  type TextInputRef,
  useColorScheme,
  useKeyboardInset,
  useRootContext,
  useSafeAreaInsets,
  View,
  type ViewRef,
} from 'nitro-ui-renderer'
import { createRef, useEffect, useState } from 'react'

import { act, device, render, screen, userEvent } from '..'
import { FakeViewSizeObserver } from '../helpers/fake-device-hybrids'

function KeyboardInset() {
  return <Text>{`Keyboard: ${useKeyboardInset()}`}</Text>
}

function SafeArea() {
  const { top, right, bottom, left } = useSafeAreaInsets()
  return <Text>{`Insets: ${top} ${right} ${bottom} ${left}`}</Text>
}

function Theme() {
  return <Text>{`Theme: ${useColorScheme()}`}</Text>
}

describe('keyboard', () => {
  test('setKeyboardInset updates useKeyboardInset()', async () => {
    await render(<KeyboardInset />)
    expect(screen.getByText('Keyboard: 0')).toBeInTheViewTree()

    await device.setKeyboardInset(336)
    expect(screen.getByText('Keyboard: 336')).toBeInTheViewTree()

    await device.setKeyboardInset(0)
    expect(screen.getByText('Keyboard: 0')).toBeInTheViewTree()
  })

  test('Keyboard.dismiss() hides the keyboard and blurs the focused input', async () => {
    const ref = createRef<TextInputRef>()
    await render(
      <View>
        <TextInput ref={ref} placeholder="Message" />
        <KeyboardInset />
      </View>,
    )
    await userEvent.type(screen.getByPlaceholderText('Message'), 'Hi')
    await device.setKeyboardInset(336)

    await Keyboard.dismiss()

    expect(ref.current!.isFocused).toBe(false)
    expect(screen.getByText('Keyboard: 0')).toBeInTheViewTree()
  })

  test('Keyboard.dismiss({ keepFocus: true }) keeps the input focused', async () => {
    const ref = createRef<TextInputRef>()
    await render(<TextInput ref={ref} placeholder="Message" />)
    await userEvent.type(screen.getByPlaceholderText('Message'), 'Hi')

    await Keyboard.dismiss({ keepFocus: true })
    expect(ref.current!.isFocused).toBe(true)
  })

  test('focusing an input blurs the previous one', async () => {
    const first = createRef<TextInputRef>()
    const second = createRef<TextInputRef>()
    await render(
      <View>
        <TextInput ref={first} placeholder="First" />
        <TextInput ref={second} placeholder="Second" />
      </View>,
    )

    await userEvent.type(screen.getByPlaceholderText('First'), 'a')
    await userEvent.type(screen.getByPlaceholderText('Second'), 'b')

    expect(first.current!.isFocused).toBe(false)
    expect(second.current!.isFocused).toBe(true)
  })
})

describe('safe-area insets', () => {
  test("default to a portrait iPhone's", async () => {
    await render(<SafeArea />)
    expect(screen.getByText('Insets: 62 0 34 0')).toBeInTheViewTree()
  })

  test('start from the device render option, with unset edges at 0', async () => {
    await render(<SafeArea />, { device: { safeAreaInsets: { top: 20 } } })
    expect(screen.getByText('Insets: 20 0 0 0')).toBeInTheViewTree()
  })

  test('setSafeAreaInsets updates useSafeAreaInsets()', async () => {
    await render(<SafeArea />)
    await device.setSafeAreaInsets({ top: 0, right: 59, bottom: 21, left: 59 })
    expect(screen.getByText('Insets: 0 59 21 59')).toBeInTheViewTree()
  })
})

describe('color scheme', () => {
  test('setColorScheme updates useColorScheme()', async () => {
    await render(<Theme />)
    expect(screen.getByText('Theme: light')).toBeInTheViewTree()

    await device.setColorScheme('dark')
    expect(screen.getByText('Theme: dark')).toBeInTheViewTree()
  })

  test("the app's own override wins until it's set back to auto", async () => {
    await render(<Theme />, { device: { colorScheme: 'dark' } })
    expect(screen.getByText('Theme: dark')).toBeInTheViewTree()

    await act(() => Appearance.setColorScheme('light'))
    expect(screen.getByText('Theme: light')).toBeInTheViewTree()

    await device.setColorScheme('dark')
    const themeForcedByApp = screen.getByText('Theme: light')
    expect(themeForcedByApp).toBeInTheViewTree()

    await act(() => Appearance.setColorScheme('auto'))
    expect(screen.getByText('Theme: dark')).toBeInTheViewTree()
  })
})

describe('size', () => {
  test('setSize notifies size listeners and resizes the root view', async () => {
    function WindowSize() {
      const viewController = useRootContext()
      const [size, setSize] = useState(() => {
        const { width, height } = viewController.view.getFrame()
        return { width, height }
      })
      useEffect(() => {
        const subscription = viewController.addOnSizeChangedListener(setSize)
        return () => subscription.remove()
      }, [viewController])
      return <Text>{`Size: ${size.width}x${size.height}`}</Text>
    }

    await render(<WindowSize />)
    expect(screen.getByText('Size: 402x874')).toBeInTheViewTree()

    await device.setSize({ width: 874, height: 402 })
    expect(screen.getByText('Size: 874x402')).toBeInTheViewTree()
  })
})

test('a size listener that changes its size affects no other view, frame or listener', async () => {
  const viewRef = createRef<ViewRef>()
  const widths: number[] = []
  function listen(size: { width: number }) {
    widths.push(size.width)
    size.width = 1
  }

  function ResizeListener() {
    const viewController = useRootContext()
    useEffect(() => {
      const subscriptions = [
        viewController.addOnSizeChangedListener(listen),
        FakeViewSizeObserver.subscribe(viewRef.current, listen),
        FakeViewSizeObserver.subscribe(viewRef.current, listen),
      ]
      return () => {
        for (const subscription of subscriptions) subscription.remove()
      }
    }, [viewController])
    return <View ref={viewRef} />
  }

  await render(<ResizeListener />)
  await device.setSize({ width: 300, height: 600 })

  expect(widths).toEqual([300, 300, 300])
  expect(viewRef.current!.getFrame().width).toBe(300)
})

describe('between tests', () => {
  test('a test changes the device', async () => {
    await device.setColorScheme('dark')
    await device.setKeyboardInset(300)
    await device.setSafeAreaInsets({})
    await act(() => Appearance.setColorScheme('dark'))
    expect(Appearance.getColorScheme()).toBe('dark')
  })

  test('the next one starts from the defaults', async () => {
    await render(
      <View>
        <Theme />
        <KeyboardInset />
        <SafeArea />
      </View>,
    )
    expect(screen.getByText('Theme: light')).toBeInTheViewTree()
    expect(screen.getByText('Keyboard: 0')).toBeInTheViewTree()
    expect(screen.getByText('Insets: 62 0 34 0')).toBeInTheViewTree()
  })
})

test('rejects invalid values', async () => {
  await expect(device.setKeyboardInset(-1)).rejects.toThrow(
    'inset must be a non-negative number of points, got: -1',
  )
  await expect(device.setSize({ width: Number.NaN, height: 1 })).rejects.toThrow(
    'width must be a non-negative number of points, got: NaN',
  )
})
