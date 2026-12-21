import {
  ScrollView,
  ScrollViewContent,
  TapGestureRecognizer,
  Text,
  TextInput,
  View,
} from 'nitro-ui-renderer'
import { useState } from 'react'

import { act, render, screen, userEvent } from '..'

const SCROLL_VIEW_CHILD_ERROR = 'ScrollView only accepts ScrollViewContent. Got <View>.'

test('a ScrollView accepts ScrollViewContent children', async () => {
  await render(
    <ScrollView>
      <ScrollViewContent>
        <Text>Note</Text>
      </ScrollViewContent>
    </ScrollView>,
  )

  expect(screen.getByText('Note')).toBeInTheViewTree()
})

test('a ScrollView may be empty or have several ScrollViewContent children, as on a device', async () => {
  await render(
    <View>
      <ScrollView />
      <ScrollView>
        <ScrollViewContent />
        <ScrollViewContent />
      </ScrollView>
    </View>,
  )

  expect(screen.root!.children).toHaveLength(2)
})

test('render throws when a ScrollView gets another child, like a device', async () => {
  await expect(
    render(
      <ScrollView>
        <View />
      </ScrollView>,
    ),
  ).rejects.toThrow(SCROLL_VIEW_CHILD_ERROR)
})

test('names the type of the rejected child', async () => {
  await expect(
    render(
      <ScrollView>
        <ScrollViewContent />
        <TextInput />
      </ScrollView>,
    ),
  ).rejects.toThrow('ScrollView only accepts ScrollViewContent. Got <TextInput>.')
})

test('checks ScrollViews nested deeper in the tree', async () => {
  await expect(
    render(
      <View>
        <ScrollView>
          <ScrollViewContent>
            <ScrollView>
              <Text>Nested</Text>
            </ScrollView>
          </ScrollViewContent>
        </ScrollView>
      </View>,
    ),
  ).rejects.toThrow('ScrollView only accepts ScrollViewContent. Got <Text>.')
})

test('rerender throws when a ScrollView gets another child', async () => {
  await render(<ScrollView />)

  await expect(
    screen.rerender(
      <ScrollView>
        <View />
      </ScrollView>,
    ),
  ).rejects.toThrow(SCROLL_VIEW_CHILD_ERROR)
})

test('throws when a state update gives a ScrollView another child', async () => {
  function Screen() {
    const [expanded, setExpanded] = useState(false)
    const tap = new TapGestureRecognizer()
    tap.onTap = () => setExpanded(true)
    return (
      <View>
        <Text gestureRecognizers={[tap]}>Expand</Text>
        <ScrollView>{expanded ? <View /> : null}</ScrollView>
      </View>
    )
  }

  await render(<Screen />)

  await expect(userEvent.tap(screen.getByText('Expand'))).rejects.toThrow(SCROLL_VIEW_CHILD_ERROR)
})

test('act throws when its update gives a ScrollView another child', async () => {
  let expand = () => {}
  function Screen() {
    const [expanded, setExpanded] = useState(false)
    expand = () => setExpanded(true)
    return <ScrollView>{expanded ? <View /> : null}</ScrollView>
  }

  await render(<Screen />)

  await expect(act(() => expand())).rejects.toThrow(SCROLL_VIEW_CHILD_ERROR)
})

test('a tree is reported once, until rerender renders it again', async () => {
  await render(<ScrollView />)
  await expect(
    screen.rerender(
      <ScrollView>
        <View />
      </ScrollView>,
    ),
  ).rejects.toThrow(SCROLL_VIEW_CHILD_ERROR)

  await act(() => {})
  await expect(
    screen.rerender(
      <ScrollView>
        <Text>Still wrong</Text>
      </ScrollView>,
    ),
  ).rejects.toThrow('ScrollView only accepts ScrollViewContent. Got <Text>.')
})
