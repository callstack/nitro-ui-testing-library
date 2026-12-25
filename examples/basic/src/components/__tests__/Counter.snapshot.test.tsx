import { render, screen, userEvent } from 'nitro-ui-testing-library'

import { Counter } from '../Counter'

test('shows the count after taps', async () => {
  await render(<Counter />)

  await userEvent.tap(screen.getByText('Increment'))

  expect(screen.getByText('Count: 1').toJSON()).toMatchInlineSnapshot(`
    <Text
      fontSize={28}
    >
      Count: 1
    </Text>
  `)
})
