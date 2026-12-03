# Introduction

## The problem

You want to write maintainable tests for your [NitroUI](https://nitro-ui.com/) components. Your tests should avoid implementation details and give you confidence that the app works for its users, so refactors (changes to implementation but not functionality) don't break them and slow you and your team down.

NitroUI renders to native views through native modules, so its components can't run in Node or Bun on their own. Running every test on a device or simulator is slow, and hard to do in CI.

## This solution

NitroUI Testing Library renders NitroUI components with [Test Renderer](https://github.com/mdjastrzebski/test-renderer) and simulates the NitroUI runtime around them: native modules, the view controller, the keyboard, safe areas and the system color scheme. Tests run in Node or Bun, with no device or simulator. Its guiding principle is:

> The more your tests resemble the way your software is used, the more confidence they can give you.

The API follows [React Native Testing Library](https://oss.callstack.com/react-native-testing-library/) (RNTL), which is inspired by [React Testing Library](https://github.com/testing-library/react-testing-library), so it will feel familiar if you've used either. Where NitroUI differs from React Native, the library follows NitroUI: for example, `userEvent.tap()` instead of `press()`, because NitroUI handles touches with gesture recognizers.

It supports [Jest](https://jestjs.io), [Vitest](https://vitest.dev) and [`bun test`](https://bun.com/docs/cli/test), with the same API on each.

:::note Supported versions

NitroUI and this library are both 0.x and change quickly, so only the latest NitroUI release is supported, currently `nitro-ui-renderer` 0.3.0, with React 19.3.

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

You can find the `SignInForm` component and its tests in the [basic example app](https://github.com/callstack/nitro-ui-testing-library/tree/main/examples/basic).
