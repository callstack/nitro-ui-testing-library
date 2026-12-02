import { render, screen, userEvent } from 'nitro-ui-testing-library'

import { SignInForm } from '../SignInForm'

async function fillIn(email: string, password: string) {
  await userEvent.type(screen.getByPlaceholderText('Email'), email)
  await userEvent.type(screen.getByPlaceholderText('Password'), password)
}

test('signs in with the entered credentials', async () => {
  const onSubmit = jest.fn(() => Promise.resolve())
  await render(<SignInForm onSubmit={onSubmit} />)

  await fillIn('Ada@Example.com', 'analytical')
  await userEvent.tap(screen.getByText('Sign in'))

  expect(await screen.findByText('Welcome, ada@example.com')).toBeMounted()
  expect(onSubmit).toHaveBeenCalledWith({ email: 'ada@example.com', password: 'analytical' })
})

test('lowercases the email as it is typed', async () => {
  await render(<SignInForm onSubmit={() => Promise.resolve()} />)

  await userEvent.type(screen.getByPlaceholderText('Email'), 'ADA@')
  expect(screen.getByPlaceholderText('Email')).toHaveDisplayValue('ada@')
})

test('checks the fields before submitting', async () => {
  const onSubmit = jest.fn(() => Promise.resolve())
  await render(<SignInForm onSubmit={onSubmit} />)

  await fillIn('ada@example.com', 'short')
  await userEvent.tap(screen.getByText('Sign in'))

  expect(screen.getByText('Password must be at least 8 characters')).toBeMounted()
  expect(onSubmit).not.toHaveBeenCalled()
})

test('shows the error when signing in fails', async () => {
  await render(<SignInForm onSubmit={() => Promise.reject(new Error('Wrong password'))} />)

  await fillIn('ada@example.com', 'analytical')
  await userEvent.tap(screen.getByText('Sign in'))

  expect(await screen.findByText('Wrong password')).toBeMounted()
  expect(screen.getByText('Sign in')).toBeMounted()
})

test('disables the button while signing in', async () => {
  let finish = () => {}
  const onSubmit = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)))
  await render(<SignInForm onSubmit={onSubmit} />)

  await fillIn('ada@example.com', 'analytical')
  await userEvent.tap(screen.getByText('Sign in'))
  expect(await screen.findByText('Signing in…')).toBeMounted()

  await userEvent.tap(screen.getByText('Signing in…'))
  expect(onSubmit).toHaveBeenCalledTimes(1)

  finish()
  expect(await screen.findByText('Welcome, ada@example.com')).toBeMounted()
})
