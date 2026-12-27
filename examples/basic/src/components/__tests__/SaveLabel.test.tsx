import { device, render, screen } from 'nitro-ui-testing-library'

import { SaveLabel } from '../SaveLabel'

test('shows the full label in a wide view', async () => {
  await render(<SaveLabel />)
  expect(screen.getByText('Save changes')).toBeInTheViewTree()
})

test('shortens the label when the view gets narrow', async () => {
  await render(<SaveLabel />)

  await device.setSize({ width: 300, height: 874 })
  expect(screen.getByText('Save')).toBeInTheViewTree()

  await device.setSize({ width: 402, height: 874 })
  expect(screen.getByText('Save changes')).toBeInTheViewTree()
})

test('starts with the short label on a narrow device', async () => {
  await render(<SaveLabel />, { device: { size: { width: 300, height: 600 } } })
  expect(screen.getByText('Save')).toBeInTheViewTree()
})
