# Keyboard and Safe Area

Screens with inputs often move content above the keyboard and keep it clear of the home indicator. NitroUI gives you `useKeyboardInset()` and `useSafeAreaInsets()` for this, and the [`device`](/docs/api/device) object lets tests change what they return.

## The component

`Composer` is a message bar pinned to the bottom of the screen. It sits above the home indicator, or above the keyboard while it's shown:

```tsx title="Composer.tsx"
import { TextInput, useKeyboardInset, useSafeAreaInsets, View } from 'nitro-ui-renderer'

import { Button } from './Button'

export function Composer({ onSend }: { onSend: () => void }) {
  const { bottom } = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()

  return (
    <View
      layout={{ flexDirection: 'row', gap: 8, padding: 8, paddingBottom: bottom + keyboardInset }}
    >
      <TextInput placeholder="Message" layout={{ flex: 1 }} />
      <Button title="Send" onPress={onSend} />
    </View>
  )
}
```

`Button` is the tappable button from the [Quick Start](/docs/start/quick-start#your-first-test).

## The tests

The device starts as a portrait iPhone 17, with a 34 point bottom inset and no keyboard:

```tsx title="Composer.test.tsx"
import { Keyboard } from 'nitro-ui-renderer'
import { device, render, screen, userEvent } from 'nitro-ui-testing-library'

import { Composer } from '../Composer'

function getBar() {
  return screen.getByPlaceholderText('Message').parent!
}

test('sits above the home indicator', async () => {
  await render(<Composer onSend={() => {}} />)
  expect(getBar()).toHaveLayout({ paddingBottom: 34 })
})

test('moves above the keyboard', async () => {
  await render(<Composer onSend={() => {}} />)

  await userEvent.type(screen.getByPlaceholderText('Message'), 'Hello')
  await device.setKeyboardInset(336)

  expect(getBar()).toHaveLayout({ paddingBottom: 34 + 336 })
})

test('drops back down when the keyboard is dismissed', async () => {
  await render(<Composer onSend={() => Keyboard.dismiss()} />)
  await device.setKeyboardInset(336)

  await userEvent.tap(screen.getByText('Send'))

  expect(getBar()).toHaveLayout({ paddingBottom: 34 })
})

test('uses the safe area of the device it starts on', async () => {
  await render(<Composer onSend={() => {}} />, { device: { safeAreaInsets: { bottom: 21 } } })
  expect(getBar()).toHaveLayout({ paddingBottom: 21 })
})
```

Focusing an input doesn't show the keyboard, so tests set the inset with `device.setKeyboardInset()`. When the app calls `Keyboard.dismiss()`, the inset goes back to 0, like on a device.

The device resets after each test, so one test's keyboard doesn't leak into the next.

## Next

- [Device API](/docs/api/device): every setter and the defaults.
- [Dark Mode recipe](/cookbook/device/dark-mode): test components that follow the color scheme.
