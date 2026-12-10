<h1>NitroUI Testing Library<br><big><big><big><big>🐆</big></big></big></big></h1>

Test [NitroUI](https://nitro-ui.com/) apps the way users use them, without a device or simulator.

**[📖 Documentation](https://oss.callstack.com/nitro-ui-testing-library/)** · [Quick Start](https://oss.callstack.com/nitro-ui-testing-library/docs/start/quick-start) · [API reference](https://oss.callstack.com/nitro-ui-testing-library/docs/api) · [Cookbook](https://oss.callstack.com/nitro-ui-testing-library/cookbook/)

## ✨ Why

- **Familiar API**: follows [React Native Testing Library](https://oss.callstack.com/react-native-testing-library/), so if you've used RNTL or React Testing Library you already know it.
- **Fast and simple**: tests run in Node or Bun on [Vitest](https://vitest.dev), [`bun test`](https://bun.com/docs/cli/test) or [Jest](https://jestjs.io). No app builds, simulators or devices.
- **Realistic interactions**: `userEvent.tap()` runs gesture recognizers, `userEvent.type()` edits native text inputs, `userEvent.scrollTo()` drags a `List` or `ScrollView` to an offset, `userEvent.pullToRefresh()` triggers a list's refresh control, and `userEvent.goBack()` and `userEvent.selectTab()` navigate like a user.
- **Simulated device**: change the keyboard, safe-area insets, color scheme or screen size, and NitroUI's own hooks see it.

## 📦 Installation

```sh
bun add --dev nitro-ui-testing-library
```

Then add the setup entry for your test runner: see [Test runner setup](https://oss.callstack.com/nitro-ui-testing-library/docs/start/quick-start#test-runner-setup) for Vitest (recommended), Bun and Jest.

Only the latest NitroUI release is supported, currently `nitro-ui-renderer` 0.5.0 with React 19.3.

## 🧪 Example

```tsx
import { render, screen, userEvent } from 'nitro-ui-testing-library'

import { Counter } from '../Counter'

test('counts taps', async () => {
  await render(<Counter />)

  await userEvent.tap(screen.getByText('Increment'))
  await userEvent.tap(screen.getByText('Increment'))

  expect(screen.getByText('Count: 2')).toBeMounted()
})
```

See [`examples/basic`](https://github.com/callstack/nitro-ui-testing-library/tree/main/examples/basic) for a complete NitroUI app tested on all three runners.

## Testing lists

`List` renders every row in data order, so queries and `userEvent` can reach them. `await userEvent.scrollTo(list, { y: 120, steps: 4 })` moves to the target in four steps, and `userEvent.pullToRefresh()` calls the refresh handler. Viewport movement, cell recycling and the native refresh indicator require a device or simulator. [Testing Lists](https://oss.callstack.com/nitro-ui-testing-library/docs/guides/testing-lists)

## Testing navigation

Apps using `nitro-ui-navigation`'s stack and bottom-tab navigators render inside your own `NavigationContainer`. Queries and `userEvent` see only the focused screens, like a user. `await userEvent.goBack()` pops the top screen, and `await userEvent.selectTab('Explore')` switches tabs. The split navigator and native chrome, like headers and tab icons, aren't supported yet. [Testing Navigation](https://oss.callstack.com/nitro-ui-testing-library/docs/guides/testing-navigation)

## 📚 Learn more

- [Introduction](https://oss.callstack.com/nitro-ui-testing-library/docs/start/intro): how it compares to end-to-end tests
- [API reference](https://oss.callstack.com/nitro-ui-testing-library/docs/api): [`render`](https://oss.callstack.com/nitro-ui-testing-library/docs/api/render), [queries](https://oss.callstack.com/nitro-ui-testing-library/docs/api/queries), [matchers](https://oss.callstack.com/nitro-ui-testing-library/docs/api/matchers), [`userEvent`](https://oss.callstack.com/nitro-ui-testing-library/docs/api/user-event) and [`device`](https://oss.callstack.com/nitro-ui-testing-library/docs/api/device)
- [How to query](https://oss.callstack.com/nitro-ui-testing-library/docs/guides/how-to-query), [Testing Navigation](https://oss.callstack.com/nitro-ui-testing-library/docs/guides/testing-navigation), [Troubleshooting](https://oss.callstack.com/nitro-ui-testing-library/docs/guides/troubleshooting) and [FAQ](https://oss.callstack.com/nitro-ui-testing-library/docs/guides/faq)
- [Cookbook](https://oss.callstack.com/nitro-ui-testing-library/cookbook/): recipes for async events, custom render, keyboard, safe area and dark mode

## 🤝 Contributing

The library lives in [`packages/testing-library`](https://github.com/callstack/nitro-ui-testing-library/tree/main/packages/testing-library).

```sh
bun install
bun run test       # Jest, Vitest and bun test, in every package
bun run validate   # format, typecheck, tests, the example app and the docs
bun run docs:dev   # the documentation site, from website/
```

See [`AGENTS.md`](https://github.com/callstack/nitro-ui-testing-library/blob/main/AGENTS.md) for more on the repo's setup.

## License

MIT
