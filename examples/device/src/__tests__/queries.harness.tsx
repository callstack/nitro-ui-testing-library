import 'nitro-ui-testing-library/harness-setup'
import { Text, TextInput, View } from 'nitro-ui-renderer'
import { render, screen, within } from 'nitro-ui-testing-library'
import { useEffect, useState } from 'react'

test('finds elements by text', async () => {
  await render(<Form />)

  expect(screen.queryByText('Late')).toBeNull()
  expect(await screen.findByText('Late')).toBeInTheViewTree()
  expect(await screen.findAllByText('Twice')).toHaveLength(2)
  expect(screen.getByText(/^onc/i)).toBe(screen.queryByText('Once'))
  expect(screen.getAllByText('Twice')).toHaveLength(2)
  expect(screen.queryAllByText('Missing')).toHaveLength(0)
  expect(() => screen.getByText('Missing')).toThrow(/Unable to find/)
  expect(() => screen.getByText('Twice')).toThrow(/Found multiple/)
})

test('finds inputs by placeholder', async () => {
  await render(<Form />)

  expect(screen.queryByPlaceholderText('Late hint')).toBeNull()
  expect(await screen.findByPlaceholderText('Late hint')).toBeInTheViewTree()
  expect(await screen.findAllByPlaceholderText('Hint', { exact: false })).toHaveLength(2)
  expect(screen.getByPlaceholderText('First hint')).toBe(
    screen.queryByPlaceholderText('First hint'),
  )
  expect(screen.getAllByPlaceholderText(/hint$/)).toHaveLength(2)
  expect(screen.queryAllByPlaceholderText('Missing')).toHaveLength(0)
})

test('finds inputs by display value', async () => {
  await render(<Form />)

  expect(screen.queryByDisplayValue('Late value')).toBeNull()
  expect(await screen.findByDisplayValue('Late value')).toBeInTheViewTree()
  expect(await screen.findAllByDisplayValue(/value$/)).toHaveLength(2)
  expect(screen.getByDisplayValue('First value')).toBe(screen.queryByDisplayValue('First value'))
  expect(screen.getAllByDisplayValue(/value$/)).toHaveLength(2)
  expect(screen.queryAllByDisplayValue('Missing')).toHaveLength(0)
})

test('scopes queries with within', async () => {
  const { root } = await render(
    <View>
      <View>
        <Text>Same</Text>
      </View>
      <View>
        <Text>Same</Text>
      </View>
    </View>,
  )

  const [, second] = root!.children
  if (typeof second !== 'object') throw new Error('Expected a second view')

  expect(within(second).getByText('Same')).toBe(second.children[0])
})

function Form() {
  const [isLate, setIsLate] = useState(false)
  useEffect(() => {
    const timeout = setTimeout(() => setIsLate(true), 200)
    return () => clearTimeout(timeout)
  }, [])

  return (
    <View>
      <Text>Once</Text>
      <Text>Twice</Text>
      <Text>Twice</Text>
      <TextInput placeholder="First hint" defaultValue="First value" />
      {isLate && <Text>Late</Text>}
      {isLate && <TextInput placeholder="Late hint" defaultValue="Late value" />}
    </View>
  )
}
