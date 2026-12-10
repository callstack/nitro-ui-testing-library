import { render, screen, userEvent } from 'nitro-ui-testing-library'

import { App } from '../App'

test('starts on the Home tab', async () => {
  await render(<App />)

  expect(screen.getByText('NitroUI')).toBeMounted()
  expect(screen.queryByText('Add screens in src/App.tsx.')).toBeNull()
})

test('switches between the Home and Explore tabs', async () => {
  await render(<App />)

  await userEvent.selectTab('Explore')
  expect(screen.getByText('Add screens in src/App.tsx.')).toBeMounted()
  expect(screen.queryByText('NitroUI')).toBeNull()

  await userEvent.selectTab('Home')
  expect(screen.getByText('NitroUI')).toBeMounted()
  expect(screen.queryByText('Add screens in src/App.tsx.')).toBeNull()
})
