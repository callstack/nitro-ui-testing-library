import 'nitro-ui-testing-library/harness-setup'
import {
  List,
  ListDataSource,
  ScrollView,
  ScrollViewContent,
  Text,
  View,
  type ViewRef,
} from 'nitro-ui-renderer'
import { render, screen, waitFor } from 'nitro-ui-testing-library'
import { deviceDriver } from 'nitro-ui-testing-library-device-driver'
import { act as reactAct, useState } from 'react'

test('lays out views', async () => {
  await render(
    <View layout={{ width: 120, height: 40 }}>
      <Text>Box</Text>
    </View>,
  )

  const view = screen.getByText('Box').parent!.refValue as ViewRef

  expect(view.getFrameInWindow()).toMatchObject({ width: 120, height: 40 })
})

test('mounts only the list rows near the screen', async () => {
  const source = new ListDataSource<{ row: { name: string } }>()
  source.replaceData(
    Array.from({ length: 200 }, (_, index) => ({
      key: String(index),
      type: 'row' as const,
      height: 60,
      data: { name: `Row ${index}` },
    })),
  )
  const onScroll = jest.fn()
  await render(
    <List
      dataSource={source}
      onScroll={onScroll}
      renderers={{ row: ({ item }) => <Text>{item.data.name}</Text> }}
    />,
  )

  expect(await screen.findByText('Row 0')).toBeInTheViewTree()
  expect(screen.queryByText('Row 150')).toBeNull()

  await dragUp()

  await waitFor(() => expect(onScroll).toHaveBeenCalled())
})

test('scrolls a ScrollView with a drag', async () => {
  const onScroll = jest.fn()
  await render(
    <ScrollView onScroll={onScroll}>
      <ScrollViewContent>
        <View layout={{ height: 3000 }}>
          <Text>Tall</Text>
        </View>
      </ScrollViewContent>
    </ScrollView>,
  )

  await dragUp()

  await waitFor(() => expect(onScroll).toHaveBeenCalled())
})

test("supports React's act()", async () => {
  let increment = () => {}
  function Count() {
    const [count, setCount] = useState(0)
    increment = () => setCount((current) => current + 1)
    return <Text>{`Count: ${count}`}</Text>
  }

  await render(<Count />)

  const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  environment.IS_REACT_ACT_ENVIRONMENT = true
  await reactAct(async () => increment())
  environment.IS_REACT_ACT_ENVIRONMENT = undefined

  expect(screen.getByText('Count: 1')).toBeInTheViewTree()
})

function dragUp() {
  return deviceDriver.drag(200, 600, 200, 300, 20)
}
