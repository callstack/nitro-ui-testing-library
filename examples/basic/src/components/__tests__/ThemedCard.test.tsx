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
