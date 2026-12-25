import 'nitro-ui-testing-library/harness-setup'
import { Text, TextInput, View } from 'nitro-ui-renderer'
import { render, screen } from 'nitro-ui-testing-library'

test('matches mounted views', async () => {
  const { root } = await renderCard()
  const [spacer, text, input] = root!.children

  expect(spacer).toBeEmptyElement()
  expect(root).not.toBeEmptyElement()
  expect(root).toContainElement(text as never)
  expect(spacer).not.toContainElement(text as never)
  expect(root).toHaveTextContent('Hello')
  expect(text).not.toHaveTextContent('Other')
  expect(input).toHaveDisplayValue('Value')
  expect(input).not.toHaveDisplayValue('Other')
  expect(text).toHaveProp('color', 'red')
  expect(text).not.toHaveProp('color', 'blue')
  expect(root).toHaveStyle({ background: 0xff0000ff })
  expect(root).not.toHaveStyle({ background: 0x00ff00ff })
  expect(root).toHaveLayout({ padding: 4 })
  expect(root).not.toHaveLayout({ padding: 5 })
})

test('fails with the same messages as in the simulation', async () => {
  await renderCard()
  const text = screen.getByText('Hello')

  expect(() => expect(text).toHaveTextContent('Other')).toThrow(
    /expect\(element\)\.toHaveTextContent/,
  )
  expect(() => expect(text).not.toHaveTextContent('Hello')).toThrow(
    /expect\(element\)\.not\.toHaveTextContent/,
  )
})

test('knows when a view is unmounted', async () => {
  const { unmount } = await renderCard()
  const text = screen.getByText('Hello')
  expect(text).toBeInTheViewTree()

  await unmount()

  expect(text).not.toBeInTheViewTree()
})

function renderCard() {
  return render(
    <View layout={{ padding: 4 }} style={{ background: 0xff0000ff }}>
      <View layout={{ width: 10, height: 10 }} />
      <Text color="red">Hello</Text>
      <TextInput defaultValue="Value" />
    </View>,
  )
}
