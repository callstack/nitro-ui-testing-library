# 🐆 NitroUI Testing Library

NitroUI Testing Library is a [Testing Library](https://testing-library.com) implementation for the [NitroUI](https://www.npmjs.com/package/nitro-ui-renderer) framework. It renders components with [Test Renderer](https://github.com/mdjastrzebski/test-renderer) and simulates the NitroUI runtime around them, so tests run in Node or Bun without a device or simulator.

The API follows [React Native Testing Library](https://github.com/callstack/react-native-testing-library), so it will feel familiar if you've used RNTL or React Testing Library. NitroUI and this library are both 0.x, so only the latest NitroUI release is supported, currently `nitro-ui-renderer` 0.3.0.

## 📦 Installation

```sh
bun add --dev nitro-ui-testing-library
```

Peer dependencies: `nitro-ui-renderer` (>= 0.3.0) and `react` (^19.3.0, the version NitroUI uses).

## 🏃 Test runners

Vitest, Bun's test runner and Jest are all supported. Add the setup entry for your runner. It mocks NitroUI's native modules, cleans up after each test and adds the custom matchers.

**Vitest** (`vitest.config.ts`):

```ts
export default defineConfig({
  test: {
    setupFiles: ['nitro-ui-testing-library/vitest-setup'],
    server: { deps: { inline: [/nitro-ui-/] } },
  },
})
```

**Bun** (`bunfig.toml`):

```toml
[test]
preload = ["nitro-ui-testing-library/bun-setup"]
```

**Jest** (`jest.config.cjs`):

```js
module.exports = {
  testEnvironment: 'node',
  setupFiles: ['nitro-ui-testing-library/jest-setup'],
  // NitroUI packages ship TypeScript sources, so compile them too.
  transformIgnorePatterns: [
    '/node_modules/(?!(\\.(bun|pnpm)/[^/]+/node_modules/)?nitro-ui-[^/]+/)',
  ],
}
```

See [`examples/basic`](examples/basic) for a complete NitroUI app tested on all three runners.

## ✨ Example

```tsx
import { render, screen, userEvent } from 'nitro-ui-testing-library'

test('counts taps', async () => {
  await render(<Counter />)

  await userEvent.tap(screen.getByText('Increment'))
  await userEvent.tap(screen.getByText('Increment'))

  expect(screen.getByText('Count: 2')).toBeMounted()
})
```

## 🧰 API

- **`render(element, { wrapper?, device? })`**: renders a component (async, so `await` it). Returns the queries plus `rerender`, `unmount`, `toJSON`, `container` and `root`.
- **`screen`**: the queries for the most recent render.
- **Queries**: `ByText`, `ByPlaceholderText` and `ByDisplayValue`, each in `getBy`, `getAllBy`, `queryBy`, `queryAllBy`, `findBy` and `findAllBy` variants. Text matches take a string or regex, with `exact` and `normalizer` options.
- **`within(element)`**: queries scoped to part of the tree.
- **`userEvent`**: simulates real interactions: `tap(element)`, and `type(element, text)` with `{Backspace}` and `{Enter}` support. Elements blocked by `isUserInteractionEnabled={false}` don't respond.
- **`device`**: simulates the environment around the app: `setKeyboardInset`, `setSafeAreaInsets`, `setColorScheme` and `setSize`. It resets after each test.
- **`waitFor(callback, options?)`**: retries until the callback stops throwing.
- **`act`** and **`cleanup`**: rarely needed directly. Cleanup runs automatically after each test.
- **Matchers**: `toBeMounted`, `toBeEmptyElement`, `toContainElement`, `toHaveTextContent`, `toHaveDisplayValue`, `toHaveProp`, `toHaveStyle` and `toHaveLayout`.

## 🤝 Contributing

```sh
bun install
bun run test   # Jest, Vitest and bun test
```

See [`AGENTS.md`](AGENTS.md) for more on the repo's setup.

## License

MIT
