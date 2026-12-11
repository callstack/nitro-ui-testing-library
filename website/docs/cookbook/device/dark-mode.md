# Dark Mode

Components that follow the system theme read it with NitroUI's `useColorScheme()`. Tests change it with [`device.setColorScheme()`](/docs/api/device#setcolorscheme), or start in dark mode with `render`'s [`device` option](/docs/api/render#device).

## The component

```tsx title="ThemedCard.tsx"
import { Text, useColorScheme, View } from 'nitro-ui-renderer'

export function ThemedCard({ title }: { title: string }) {
  const dark = useColorScheme() === 'dark'
  return (
    <View
      style={{ background: dark ? 0x1c1c1eff : 0xffffffff, cornerRadius: 12 }}
      layout={{ padding: 16 }}
    >
      <Text color={dark ? 'white' : 'black'}>{title}</Text>
    </View>
  )
}
```

## The tests

```tsx title="ThemedCard.test.tsx"
import { device, render, screen } from 'nitro-ui-testing-library'

import { ThemedCard } from '../ThemedCard'

test('is light by default', async () => {
  await render(<ThemedCard title="Notes" />)
  expect(screen.getByText('Notes')).toHaveProp('color', 'black')
})

test('follows the system dark mode', async () => {
  await render(<ThemedCard title="Notes" />)

  await device.setColorScheme('dark')

  expect(screen.getByText('Notes')).toHaveProp('color', 'white')
  expect(screen.getByText('Notes').parent).toHaveStyle({ background: 0x1c1c1eff })
})

test('starts in dark mode', async () => {
  await render(<ThemedCard title="Notes" />, { device: { colorScheme: 'dark' } })
  expect(screen.getByText('Notes')).toHaveProp('color', 'white')
})
```

## App overrides

If your app lets users pick a theme with `Appearance.setColorScheme('light' | 'dark')`, that choice wins over the system scheme, until the app sets it back to `'auto'`. Call it inside [`act`](/docs/api/misc/other#act), since it updates components outside the library's APIs:

```tsx
import { Appearance } from 'nitro-ui-renderer'
import { act, device, render, screen } from 'nitro-ui-testing-library'

import { ThemedCard } from '../ThemedCard'

test("keeps the app's light theme in system dark mode", async () => {
  await render(<ThemedCard title="Notes" />)

  await act(() => Appearance.setColorScheme('light'))
  await device.setColorScheme('dark')

  // Still light: the app's choice wins.
  expect(screen.getByText('Notes')).toHaveProp('color', 'black')
})
```

## Next

- [Device API](/docs/api/device): every setter and the defaults.
- [Keyboard and Safe Area recipe](/cookbook/device/keyboard-and-safe-area): test layouts that move with the keyboard.
