import { ScrollView, ScrollViewContent, Text, TextInput, View } from 'nitro-ui-renderer'
import { Component, type ReactNode, useState } from 'react'

import { act, render, screen } from '..'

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

test('names the rejected child and says where to move it', async () => {
  await expect(
    render(
      <ScrollView>
        <ScrollViewContent />
        <TextInput />
      </ScrollView>,
    ),
  ).rejects.toThrow(
    'ScrollView only accepts ScrollViewContent. Got <TextInput>.\n\n' +
      "Move <TextInput> into the ScrollView's single ScrollViewContent, and add one if it has none.",
  )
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

test('throws when a state change adds another child, last or before a sibling', async () => {
  for (const sibling of [null, <ScrollViewContent key="content" />]) {
    const { Expandable, expand } = createExpandable(sibling)
    await render(<Expandable />)

    await expect(act(expand)).rejects.toThrow(SCROLL_VIEW_CHILD_ERROR)
  }
})

test('an error boundary catches a wrong child from a state change', async () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const { Expandable, expand } = createExpandable()
    await render(
      <ErrorBoundary>
        <Expandable />
      </ErrorBoundary>,
    )

    await act(expand)

    expect(screen.getByText(/ScrollView only accepts ScrollViewContent/)).toBeInTheViewTree()
  } finally {
    consoleError.mockRestore()
  }
})

test('render throws when ScrollViewContent is outside a ScrollView, like iOS', async () => {
  const message = '<ScrollViewContent> must be the direct and only child of <ScrollView>!'

  await expect(render(<ScrollViewContent />)).rejects.toThrow(message)
  await expect(
    render(
      <View>
        <ScrollViewContent />
      </View>,
    ),
  ).rejects.toThrow(message)
})

/** A `ScrollView` that gets a `View` child, before `sibling`, when `expand` runs. */
function createExpandable(sibling: ReactNode = null) {
  let setExpanded: (expanded: boolean) => void = () => {}
  function Expandable() {
    const [expanded, setState] = useState(false)
    setExpanded = setState
    return (
      <ScrollView>
        {expanded ? <View /> : null}
        {sibling}
      </ScrollView>
    )
  }

  return { Expandable, expand: () => setExpanded(true) }
}

class ErrorBoundary extends Component<{ children: ReactNode }, { message?: string }> {
  state: { message?: string } = {}

  static getDerivedStateFromError(error: Error) {
    return { message: error.message }
  }

  render() {
    return this.state.message ? <Text>{this.state.message}</Text> : this.props.children
  }
}
