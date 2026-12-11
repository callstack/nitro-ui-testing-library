# Introduction

NitroUI Testing Library brings the [Testing Library](https://testing-library.com/) approach to [NitroUI](https://nitro-ui.com/) apps. If you've used [React Testing Library](https://github.com/testing-library/react-testing-library) or [React Native Testing Library](https://oss.callstack.com/react-native-testing-library/) (RNTL), it will feel familiar: render a component, find elements by what the user sees, interact with them, and check the result. The API follows RNTL, except where NitroUI works differently: for example, `userEvent.tap()` instead of `press()`.

Tests run in Node or Bun, with no device or simulator, on [Vitest](https://vitest.dev) (recommended), [`bun test`](https://bun.com/docs/cli/test) or [Jest](https://jestjs.io).

:::note Supported versions

NitroUI and this library are both 0.x and change quickly, so only the latest NitroUI release is supported, currently `nitro-ui-renderer` 0.6.0, with React 19.3.

:::

## Example

```tsx
import { render, screen, userEvent } from 'nitro-ui-testing-library'

import { SignInForm } from '../SignInForm'

test('signs in with the entered credentials', async () => {
  const onSubmit = jest.fn(() => Promise.resolve())
  await render(<SignInForm onSubmit={onSubmit} />)

  await userEvent.type(screen.getByPlaceholderText('Email'), 'ada@example.com')
  await userEvent.type(screen.getByPlaceholderText('Password'), 'analytical')
  await userEvent.tap(screen.getByText('Sign in'))

  expect(await screen.findByText('Welcome, ada@example.com')).toBeMounted()
  expect(onSubmit).toHaveBeenCalledWith({ email: 'ada@example.com', password: 'analytical' })
})
```

The examples in these docs use Jest's `jest.fn()`; on Vitest, use `vi.fn()`. You can find the `SignInForm` component and its tests in the [basic example app](https://github.com/callstack/nitro-ui-testing-library/tree/main/examples/basic).

## Compared to end-to-end tests

End-to-end (E2E) frameworks, such as [e2e](https://e2e.com), [Maestro](https://maestro.dev), [Appium](https://appium.io) or [XCUITest](https://developer.apple.com/documentation/xctest), drive your real app on a device or simulator. This library renders your components in a simulated NitroUI runtime instead.

|                   | NitroUI Testing Library                                                                                         | E2E tests                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Speed             | Hundreds of tests in seconds                                                                                    | Seconds to minutes per test                                                                     |
| Setup             | Just your test runner, locally and in CI                                                                        | App builds and simulators or devices, locally and in CI                                         |
| What you can test | Components and screens. Edge cases, such as API errors, slow responses or a small screen, are easy to reproduce | The whole app as users get it, including navigation and backends. Edge cases are hard to set up |
| What it catches   | Bugs in your logic and UI behavior, but not in native code                                                      | Anything users would hit, including native layout and rendering                                 |
| When a test fails | Reliable results, and errors that point to your code                                                            | Can be flaky, and needs screenshots, videos and logs to debug                                   |

JS-based integration tests and E2E tests both play an important role in testing an app. Combine their strengths to get good coverage from a test suite that runs efficiently: cover behavior and edge cases with integration tests, and check the key user journeys on a device with E2E tests.

## Next

- [Quick Start](/docs/start/quick-start): install the library and write your first test.
- [API reference](/docs/api): look up `render`, queries, matchers, `userEvent` and `device`.
