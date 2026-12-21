# Custom Render

Most apps wrap their screens in providers: a theme, a store, a query client. Instead of repeating them in every test, write a `renderWithProviders` function that wraps the element for you. Replace `ThemeProvider` and `StoreProvider` with your app's own providers.

```tsx title="test-utils.tsx"
import type { ReactElement } from 'react'
import { render, type RenderOptions } from 'nitro-ui-testing-library'

import { ThemeProvider } from '../src/theme'
import { StoreProvider, createStore } from '../src/store'

type Options = RenderOptions & {
  store?: ReturnType<typeof createStore>
}

export async function renderWithProviders(
  element: ReactElement,
  { store = createStore(), wrapper: Wrapper, ...options }: Options = {},
) {
  const result = await render(element, {
    ...options,
    wrapper: ({ children }: { children: ReactElement }) => (
      <StoreProvider store={store}>
        <ThemeProvider>{Wrapper ? <Wrapper>{children}</Wrapper> : children}</ThemeProvider>
      </StoreProvider>
    ),
  })
  // Not a spread: `root` and `container` are getters that follow rerenders.
  return Object.assign(result, { store })
}
```

Use it like `render`. `screen` still works, since it holds the latest render:

```tsx title="Cart.test.tsx"
import { screen } from 'nitro-ui-testing-library'

import { Cart } from '../src/Cart'
import { createStore } from '../src/store'
import { renderWithProviders } from '../test-utils'

test('shows the items in the cart', async () => {
  const store = createStore({ cart: [{ id: 1, name: 'Coffee' }] })
  await renderWithProviders(<Cart />, { store })

  expect(screen.getByText('Coffee')).toBeInTheViewTree()
})
```

`renderWithProviders` passes the other options through, so tests can still set the starting [`device`](/docs/api/render#device):

```tsx
await renderWithProviders(<Cart />, { device: { colorScheme: 'dark' } })
```

## Next

- [`render` options](/docs/api/render#options): `wrapper` and `device`.
- [Dark Mode recipe](/cookbook/device/dark-mode): start a test in dark mode.
