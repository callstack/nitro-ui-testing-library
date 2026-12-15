# Async Events

Many components update after something asynchronous: a network request, a timer, an animation callback. This recipe shows how to wait for those updates.

## Waiting for a promise

This form calls `onSubmit` and shows a welcome message once it resolves. While it waits, its button reads "Signing in…" and ignores taps. The full component is [`SignInForm.tsx`](https://github.com/callstack/nitro-ui-testing-library/blob/main/examples/basic/src/components/SignInForm.tsx) in the example app.

```tsx title="SignInForm.test.tsx"
import { render, screen, userEvent } from 'nitro-ui-testing-library'

import { SignInForm } from '../SignInForm'

test('signs in with the entered credentials', async () => {
  const onSubmit = jest.fn(() => Promise.resolve())
  await render(<SignInForm onSubmit={onSubmit} />)

  await userEvent.type(screen.getByPlaceholderText('Email'), 'ada@example.com')
  await userEvent.type(screen.getByPlaceholderText('Password'), 'analytical')
  await userEvent.tap(screen.getByText('Sign in'))

  expect(await screen.findByText('Welcome, ada@example.com')).toBeInTheViewTree()
})
```

`userEvent.tap()` resolves once the tap's handlers ran, but it doesn't wait for promises they start. `findByText` retries until the welcome message appears, or fails after a second.

## Checking the in-between state

To check what the user sees while the request is pending, control when it resolves:

```tsx
test('disables the button while signing in', async () => {
  let finish = () => {}
  const onSubmit = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)))
  await render(<SignInForm onSubmit={onSubmit} />)

  await userEvent.type(screen.getByPlaceholderText('Email'), 'ada@example.com')
  await userEvent.type(screen.getByPlaceholderText('Password'), 'analytical')
  await userEvent.tap(screen.getByText('Sign in'))
  expect(await screen.findByText('Signing in…')).toBeInTheViewTree()

  // A second tap while signing in does nothing.
  await userEvent.tap(screen.getByText('Signing in…'))
  expect(onSubmit).toHaveBeenCalledTimes(1)

  finish()
  expect(await screen.findByText('Welcome, ada@example.com')).toBeInTheViewTree()
})
```

## Waiting for timers

For components that wait on timers, use your runner's fake timers. `findBy*` queries and `waitFor` advance them for you. This toast hides itself after 3 seconds:

```tsx title="Toast.tsx"
import { Text } from 'nitro-ui-renderer'
import { useEffect, useState } from 'react'

export function Toast({ message }: { message: string }) {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 3000)
    return () => clearTimeout(timer)
  }, [])

  return visible ? <Text>{message}</Text> : null
}
```

```tsx title="Toast.test.tsx"
import { render, screen, waitFor } from 'nitro-ui-testing-library'

import { Toast } from '../Toast'

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

test('hides the toast after 3 seconds', async () => {
  await render(<Toast message="Saved" />)
  expect(screen.getByText('Saved')).toBeInTheViewTree()

  await waitFor(() => expect(screen.queryByText('Saved')).not.toBeInTheViewTree(), {
    timeout: 5000,
  })
})
```

On Vitest, use `vi.useFakeTimers()`. See [Async utilities](/docs/api/misc/async) for the details.

## Next

- [Async utilities](/docs/api/misc/async): `waitFor` options and fake timers.
- [Understanding Act](/docs/advanced/understanding-act): why the library's APIs are async.
