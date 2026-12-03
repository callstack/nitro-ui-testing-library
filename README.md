<h1>NitroUI Testing Library<br><big>🐆</big></h1>

NitroUI Testing Library is a [Testing Library](https://testing-library.com) implementation for the [NitroUI](https://nitro-ui.com/) framework. It renders components with [Test Renderer](https://github.com/mdjastrzebski/test-renderer) and simulates the NitroUI runtime around them, so tests run in Node or Bun without a device or simulator.

The API follows [React Native Testing Library](https://github.com/callstack/react-native-testing-library), so it will feel familiar if you've used RNTL or React Testing Library. NitroUI and this library are both 0.x, so only the latest NitroUI release is supported, currently `nitro-ui-renderer` 0.3.0.

## 📦 Installation

```sh
bun add --dev nitro-ui-testing-library
```

Peer dependencies: `nitro-ui-renderer` (>= 0.3.0) and `react` (^19.3.0, the version NitroUI uses).

## 🏃 Test runners

Vitest, Bun test and Jest are all supported. Vitest is the recommended runner for now. Bun test still lacks a few things, such as snapshot formatting, which should improve over time. Add the setup entry for your runner. It mocks NitroUI's native modules, cleans up after each test and adds the custom matchers.

**Vitest** (`vitest.config.ts`):

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Lets tests use `test` and `expect` without importing them.
    globals: true,
    setupFiles: ['nitro-ui-testing-library/vitest-setup'],
    // NitroUI packages ship TypeScript sources, so compile them too.
    server: { deps: { inline: [/nitro-ui-/] } },
  },
})
```

**Bun test** (`bunfig.toml`):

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

Jest compiles TypeScript and JSX with Babel:

```sh
bun add --dev jest babel-jest @babel/core @babel/preset-env @babel/preset-typescript @babel/preset-react @babel/plugin-syntax-decorators
```

```js
// babel.config.cjs
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    '@babel/preset-typescript',
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  // NitroUI's native module specs use decorators.
  plugins: [['@babel/plugin-syntax-decorators', { version: '2023-11' }]],
}
```

**TypeScript**: the NitroUI template's `tsconfig.json` loads no global types, so add your runner's test types. On Vitest and Bun, also add the setup entry, which adds the matcher types (on Jest, importing the library adds them):

```jsonc
{
  "extends": "nitro-ui-cli/tsconfig.json",
  "compilerOptions": {
    // Jest:   ["jest"] (with @types/jest)
    // Vitest: ["vitest/globals", "nitro-ui-testing-library/vitest-setup"]
    // Bun:    ["bun", "bun-types/test-globals", "nitro-ui-testing-library/bun-setup"] (with @types/bun)
    "types": ["vitest/globals", "nitro-ui-testing-library/vitest-setup"],
  },
  "include": ["src"],
}
```

See [`examples/basic`](https://github.com/callstack/nitro-ui-testing-library/tree/main/examples/basic) for a complete NitroUI app tested on all three runners.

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

This repo is a monorepo. The library lives in [`packages/testing-library`](https://github.com/callstack/nitro-ui-testing-library/tree/main/packages/testing-library), and [`examples/basic`](https://github.com/callstack/nitro-ui-testing-library/tree/main/examples/basic) is an app that uses it like yours would.

```sh
bun install
bun run test       # Jest, Vitest and bun test, in every package
bun run validate   # format, typecheck, tests, the example app and the docs
bun run docs:dev   # the documentation site, from website/
```

See [`AGENTS.md`](https://github.com/callstack/nitro-ui-testing-library/blob/main/AGENTS.md) for more on the repo's setup.

## License

MIT
