import 'nitro-ui-testing-library/harness-setup'
import { TapGestureRecognizer, Text, TextInput, View } from 'nitro-ui-renderer'
import { Platform } from 'nitro-ui-core'
import { render, screen, userEvent } from 'nitro-ui-testing-library'

test('taps the center of an element', async () => {
  const onTap = jest.fn()
  await render(<TapArea onTap={onTap} />)

  await userEvent.tap(screen.getByText('Tap area'))

  expect(onTap).toHaveBeenCalledTimes(1)
})

test('types and deletes text', async () => {
  await render(<TextInput placeholder="Name" defaultValue="x" />)
  const input = screen.getByPlaceholderText('Name')

  await userEvent.type(input, 'yz{Backspace}')

  expect(input).toHaveDisplayValue('xy')
})

test('types several lines', async () => {
  await render(<TextInput multiline placeholder="Notes" layout={{ height: 80 }} />)
  const input = screen.getByPlaceholderText('Notes')

  await userEvent.type(input, 'ab{Enter}c')

  expect(input).toHaveDisplayValue('ab\nc', { normalizer: (value) => value })
})

test('rejects what a device cannot do yet', async () => {
  await render(<Text>Row</Text>)

  await expect(userEvent.scrollTo(screen.getByText('Row'), { y: 10 })).rejects.toThrow(
    "userEvent.scrollTo() isn't supported on a device yet.",
  )
})

test('delivers a tap on a covered view like the platform does', async () => {
  const onTap = jest.fn()
  await render(
    <View>
      <TapArea onTap={onTap} />
      <View
        layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        style={{ background: 0xff0000ff }}
      />
    </View>,
  )

  await userEvent.tap(screen.getByText('Tap area'))

  expect(onTap).toHaveBeenCalledTimes(Platform.OS === 'android' ? 1 : 0)
})

function TapArea({ onTap }: { onTap: () => void }) {
  const recognizer = new TapGestureRecognizer()
  recognizer.onTap = onTap
  return (
    <View gestureRecognizers={[recognizer]} layout={{ width: 200, height: 60, marginTop: 200 }}>
      <Text>Tap area</Text>
    </View>
  )
}
