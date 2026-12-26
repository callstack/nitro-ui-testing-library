import { ScrollView, ScrollViewContent, Text, TextInput, View } from 'nitro-ui-renderer'

import { render, screen, within } from '..'

function Profile() {
  return (
    <View>
      <View>
        <Text fontWeight="bold">Ada Lovelace</Text>
        <Text text="Mathematician" />
      </View>
      <TextInput placeholder="Email" defaultValue="ada@example.com" />
      <TextInput placeholder="Bio" multiline />
      <ScrollView>
        <ScrollViewContent>
          <Text>Note 1</Text>
          <Text>Note 2</Text>
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}

describe('*ByText', () => {
  test('matches string children', async () => {
    await render(<Profile />)
    expect(screen.getByText('Ada Lovelace')).toHaveProp('fontWeight', 'bold')
  })

  test('matches the `text` prop', async () => {
    await render(<Profile />)
    expect(screen.getByText('Mathematician').type).toBe('Text')
  })

  test('matches every element with a global regex', async () => {
    await render(
      <View>
        <Text>Save</Text>
        <Text>Save</Text>
      </View>,
    )
    expect(screen.getAllByText(/save/gi)).toHaveLength(2)
  })

  test('supports regex and non-exact matching', async () => {
    await render(<Profile />)
    expect(screen.getAllByText(/^Note \d$/)).toHaveLength(2)
    expect(screen.getByText('lovelace', { exact: false })).toHaveTextContent('Ada Lovelace')
  })

  test('normalizes whitespace by default, or with a custom normalizer', async () => {
    await render(<Text>{'  Hello\n  world  '}</Text>)
    expect(screen.queryByText('Hello world')).toBeInTheViewTree()
    expect(
      screen.queryByText('Hello world', { normalizer: (text) => text }),
    ).not.toBeInTheViewTree()
  })

  test('matches interpolated children as one string', async () => {
    await render(<Text>Count: {String(3)}</Text>)
    expect(screen.queryByText('Count: 3')).toBeInTheViewTree()
  })

  test('queryBy returns null when missing', async () => {
    await render(<Profile />)
    expect(screen.queryByText('Grace Hopper')).not.toBeInTheViewTree()
    expect(screen.queryAllByText('Grace Hopper')).toEqual([])
  })

  test('getBy throws with the rendered tree when missing', async () => {
    await render(<Text>Hello</Text>)
    expect(() => screen.getByText('Bye')).toThrow(
      'Unable to find an element with text: Bye\n\n<Text>\n  Hello\n</Text>',
    )
  })

  test('getBy and queryBy throw when multiple match', async () => {
    await render(<Profile />)
    expect(() => screen.getByText(/Note/)).toThrow('Found multiple elements with text: /Note/')
    expect(() => screen.queryByText(/Note/)).toThrow('Found multiple elements with text: /Note/')
  })

  test('errors point at the test, not the library', async () => {
    await render(<Profile />)
    let stack = ''
    try {
      screen.getByText('Missing')
    } catch (error) {
      stack = (error as Error).stack ?? ''
    }

    const frames = stack.split('\n').filter((line) => line.trim().startsWith('at '))
    expect(frames[0]).toContain('queries.test.tsx')
  })
})

describe('*ByPlaceholderText and *ByDisplayValue', () => {
  test('find text inputs', async () => {
    await render(<Profile />)
    const email = screen.getByPlaceholderText('Email')
    expect(screen.getByDisplayValue('ada@example.com')).toBe(email)
    expect(screen.getByPlaceholderText('Bio')).toHaveProp('multiline', true)
    expect(screen.getAllByPlaceholderText(/e/i)).toHaveLength(1)
  })

  test('an empty input has an empty display value', async () => {
    await render(<Profile />)
    expect(screen.getByDisplayValue('')).toBe(screen.getByPlaceholderText('Bio'))
  })
})

describe('within', () => {
  test('scopes queries to an element', async () => {
    await render(<Profile />)
    const scrollView = screen.getByText('Note 1').parent!.parent!
    expect(within(scrollView).getAllByText(/Note/)).toHaveLength(2)
    expect(within(scrollView).queryByText('Ada Lovelace')).not.toBeInTheViewTree()
  })
})

describe('render result', () => {
  test('has the same queries as screen', async () => {
    const { getByText } = await render(<Text>Hello</Text>)
    expect(getByText('Hello')).toBe(screen.getByText('Hello'))
  })

  test('queries follow rerenders', async () => {
    await render(<Text>Before</Text>)
    await screen.rerender(<Text>After</Text>)
    expect(screen.queryByText('Before')).not.toBeInTheViewTree()
    expect(screen.queryByText('After')).toBeInTheViewTree()
  })
})
