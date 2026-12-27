import {
  ListDataSource,
  List,
  type ListRenderers,
  type ScrollEvent,
  TapGestureRecognizer,
  Text,
  TextInput,
  View,
} from 'nitro-ui-renderer'
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { attachContainer, createRoot } from 'test-renderer'

import { act, render, screen, userEvent, within } from '..'
import { createFakeListView } from '../helpers/fake-list-view'
import { HOST_LIST_VIEW, TEXT_COMPONENT_TYPES } from '../helpers/host-components'
import { createRefValue } from '../helpers/ref-values'
import { RootProviders } from '../helpers/root-providers'
import { getTextContent } from '../helpers/text-content'

type Types = { message: { text: string } }

function createSource(texts: string[]) {
  const source = new ListDataSource<Types>()
  source.replaceData(texts.map(message))
  return source
}

function message(text: string) {
  return { key: text, type: 'message' as const, data: { text } }
}

function Messages({ source }: { source: ListDataSource<Types> }) {
  return (
    <List
      dataSource={source}
      renderers={{ message: ({ item }) => <Text>{item.data.text}</Text> }}
    />
  )
}

function getTexts() {
  return screen.getAllByText(/.*/).map(getTextContent)
}

test('renders a row for every item', async () => {
  await render(<Messages source={createSource(['Hello', 'World'])} />)

  expect(screen.getByText('Hello')).toBeInTheViewTree()
  expect(screen.getByText('World')).toBeInTheViewTree()
  expect(getTexts()).toEqual(['Hello', 'World'])
})

test('hides the slow row bind warning, but not warnings from rows', async () => {
  const warnings: unknown[] = []
  const warn = jest.spyOn(console, 'warn').mockImplementation((message) => {
    warnings.push(message)
  })

  try {
    function SlowRow({ text }: { text: string }) {
      const start = performance.now()
      let elapsed = 0
      // External fact: `List` warns only when a row takes longer than a 120 Hz frame (8.3 ms).
      while (elapsed < 10) elapsed = performance.now() - start

      // oxlint-disable-next-line no-console -- the warning under test
      console.warn(`Row warning: ${text}`)
      return <Text>{text}</Text>
    }

    await render(
      <List
        dataSource={createSource(['Slow'])}
        renderers={{ message: ({ item }) => <SlowRow text={item.data.text} /> }}
      />,
    )

    expect(screen.getByText('Slow')).toBeInTheViewTree()
    expect(warnings).toContain('Row warning: Slow')
    expect(warnings.filter((message) => message !== 'Row warning: Slow')).toEqual([])
  } finally {
    warn.mockRestore()
  }
})

test('renders and updates rows under fake timers', async () => {
  jest.useFakeTimers()
  try {
    const source = createSource(['Before'])
    await render(<Messages source={source} />)

    expect(screen.getByText('Before')).toBeInTheViewTree()

    await act(() => source.replaceData([message('After')]))
    expect(screen.getByText('After')).toBeInTheViewTree()
    expect(screen.queryByText('Before')).toBeNull()
  } finally {
    jest.useRealTimers()
  }
})

test('each row is in its own ListCell, inside the list', async () => {
  await render(<Messages source={createSource(['Hello', 'World'])} />)
  const list = screen.root!
  const cell = screen.getByText('Hello').parent!

  expect(list.type).toBe('ListView')
  expect(cell.type).toBe('ListCell')
  expect(cell.toJSON()?.props).toEqual({})
  expect(cell.parent).toBe(list)
  expect(list.children).toHaveLength(2)
})

test('within() scopes queries to one row, also with several root elements', async () => {
  const source = createSource(['Ada', 'Grace'])
  await render(
    <List
      dataSource={source}
      renderers={{
        message: ({ item }) => (
          <>
            <Text>{item.data.text}</Text>
            <Text>Follow</Text>
          </>
        ),
      }}
    />,
  )
  const cell = screen.getByText('Grace').parent!

  expect(screen.getAllByText('Follow')).toHaveLength(2)
  expect(within(cell).getByText('Follow').parent).toBe(cell)
  expect(within(cell).queryByText('Ada')).not.toBeInTheViewTree()
})

test('rows get the index and context from above the list', async () => {
  const Theme = createContext('light')
  function Row({ text, index }: { text: string; index: number }) {
    return <Text>{`${index}: ${text} (${useContext(Theme)})`}</Text>
  }

  const source = createSource(['a', 'b'])

  await render(
    <Theme.Provider value="dark">
      <List
        dataSource={source}
        renderers={{ message: ({ item, index }) => <Row text={item.data.text} index={index} /> }}
      />
    </Theme.Provider>,
  )

  expect(getTexts()).toEqual(['0: a (dark)', '1: b (dark)'])
})

test('data source changes update the rows', async () => {
  const source = createSource(['a', 'b', 'c'])
  await render(<Messages source={source} />)

  await act(() => source.removeItem(1))
  expect(getTexts()).toEqual(['a', 'c'])

  await act(() => source.updateItem(0, { ...message('a'), data: { text: 'A' } }))
  expect(getTexts()).toEqual(['A', 'c'])

  await act(() => source.insertItem(2, message('d')))
  expect(getTexts()).toEqual(['A', 'c', 'd'])

  await act(() => source.replaceData([]))
  expect(screen.queryAllByText(/.*/)).toHaveLength(0)
})

test('rows keep their state while their item stays', async () => {
  function Counter({ text }: { text: string }) {
    const [mounts, setMounts] = useState(0)
    useEffect(() => setMounts((n) => n + 1), [])
    return <Text>{`${text} ${mounts}`}</Text>
  }

  const source = createSource(['a'])
  await render(
    <List
      dataSource={source}
      renderers={{ message: ({ item }) => <Counter text={item.data.text} /> }}
    />,
  )
  expect(screen.getByText('a 1')).toBeInTheViewTree()

  await act(() => source.insertItem(1, message('b')))
  expect(screen.getByText('a 1')).toBeInTheViewTree()
  expect(screen.getByText('b 1')).toBeInTheViewTree()
})

test('a new data source replaces the rows', async () => {
  await render(<Messages source={createSource(['a'])} />)
  await screen.rerender(<Messages source={createSource(['b'])} />)

  expect(getTexts()).toEqual(['b'])
})

test('changing the axis remounts the list and keeps the rows', async () => {
  function AxisList({
    source,
    horizontal,
  }: {
    source: ListDataSource<Types>
    horizontal: boolean
  }) {
    return (
      <List
        dataSource={source}
        horizontal={horizontal}
        renderers={{ message: ({ item }) => <Text>{item.data.text}</Text> }}
      />
    )
  }

  const source = createSource(['a', 'b'])
  await render(<AxisList source={source} horizontal={false} />)
  const before = screen.root

  await act(async () => {
    source.insertItem(0, message('z'))
    await screen.rerender(<AxisList source={source} horizontal />)
  })

  expect(screen.root).not.toBe(before)
  expect(screen.root).toHaveProp('horizontal', true)
  expect(getTexts()).toEqual(['z', 'a', 'b'])
  expect(screen.root!.children).toHaveLength(3)
})

test('unmounting the list removes its rows and unsubscribes', async () => {
  const source = createSource(['a'])
  await render(
    <View>
      <Messages source={source} />
    </View>,
  )
  await screen.rerender(<View />)

  expect(screen.queryByText('a')).not.toBeInTheViewTree()
  await act(() => source.insertItem(1, message('b')))
  expect(screen.queryByText('b')).not.toBeInTheViewTree()
})

test('stops binding rows when the list unmounts during a bind', async () => {
  const source = createSource(['a', 'b'])
  const rendered: string[] = []
  function Row({ text, remove }: { text: string; remove: () => void }) {
    rendered.push(text)
    useLayoutEffect(() => {
      if (text === 'a') remove()
    }, [text, remove])
    return <Text>{text}</Text>
  }

  function App() {
    const [show, setShow] = useState(true)
    return (
      <View>
        {show && (
          <List
            dataSource={source}
            renderers={{
              message: ({ item }) => <Row text={item.data.text} remove={() => setShow(false)} />,
            }}
          />
        )}
      </View>
    )
  }

  await render(<App />)
  expect(rendered).toEqual(['a'])
  expect(screen.root!.children).toHaveLength(0)
  await act(() => source.insertItem(2, message('c')))
  expect(screen.root!.children).toHaveLength(0)
})

test('unmounting the root with a list in it', async () => {
  const source = createSource(['a'])
  await render(<Messages source={source} />)

  await expect(screen.unmount()).resolves.toBeUndefined()
  expect(screen.toJSON()).toBeNull()
  await act(() => source.insertItem(1, message('b')))
})

test('a list renders inside other views', async () => {
  await render(
    <View>
      <Text>Header</Text>
      <Messages source={createSource(['a'])} />
    </View>,
  )

  expect(getTexts()).toEqual(['Header', 'a'])
})

test('taps reach recognizers inside rows', async () => {
  function Row({ text }: { text: string }) {
    const [taps, setTaps] = useState(0)
    const tap = useMemo(() => {
      const recognizer = new TapGestureRecognizer()
      recognizer.onTap = () => setTaps((n) => n + 1)
      return recognizer
    }, [])
    return (
      <View gestureRecognizers={[tap]}>
        <Text>{`${text} ${taps}`}</Text>
      </View>
    )
  }

  const source = createSource(['a'])
  await render(
    <List
      dataSource={source}
      renderers={{ message: ({ item }) => <Row text={item.data.text} /> }}
    />,
  )

  await userEvent.tap(screen.getByText('a 0'))
  expect(screen.getByText('a 1')).toBeInTheViewTree()
})

test('toJSON() shows each row inside its cell', async () => {
  await render(<Messages source={createSource(['a', 'b'])} />)

  expect(screen.toJSON()).toMatchObject({
    type: 'ListView',
    children: [
      { type: 'ListCell', props: {}, children: [{ type: 'Text', children: ['a'] }] },
      { type: 'ListCell', props: {}, children: [{ type: 'Text', children: ['b'] }] },
    ],
  })
})

test('each item type renders with its own renderer', async () => {
  type FeedTypes = { header: { title: string }; message: { text: string } }
  const source = new ListDataSource<FeedTypes>()
  source.replaceData([
    { key: 'today', type: 'header', data: { title: 'Today' } },
    { key: 'm1', type: 'message', data: { text: 'Hi' } },
  ])

  await render(
    <List
      dataSource={source}
      renderers={{
        header: ({ item }) => <Text fontWeight="bold">{item.data.title}</Text>,
        message: ({ item }) => <Text>{item.data.text}</Text>,
      }}
    />,
  )

  expect(screen.getByText('Today')).toHaveProp('fontWeight', 'bold')
  expect(screen.getByText('Hi')).not.toHaveProp('fontWeight')
})

test('an empty list renders no rows, next to an empty state', async () => {
  function Inbox({ source }: { source: ListDataSource<Types> }) {
    const [count, setCount] = useState(source.itemCount)
    useEffect(() => source.subscribe((snapshot) => setCount(snapshot.entries.length)), [source])
    return (
      <View>
        {count === 0 && <Text>No messages</Text>}
        <Messages source={source} />
      </View>
    )
  }

  const source = createSource([])
  await render(<Inbox source={source} />)

  expect(getTexts()).toEqual(['No messages'])

  await act(() => source.insertItem(0, message('Hello')))
  expect(getTexts()).toEqual(['Hello'])
})

test('rows loaded asynchronously appear for findBy and waitFor', async () => {
  const consoleError = jest.spyOn(console, 'error')
  function Feed() {
    const [source] = useState(() => new ListDataSource<Types>())
    useEffect(() => {
      const timer = setTimeout(() => source.replaceData([message('Loaded')]), 50)
      return () => clearTimeout(timer)
    }, [source])
    return <Messages source={source} />
  }

  await render(<Feed />)

  expect(screen.queryByText('Loaded')).not.toBeInTheViewTree()
  expect(await screen.findByText('Loaded')).toBeInTheViewTree()
  expect(consoleError).not.toHaveBeenCalled()
  consoleError.mockRestore()
})

test('rows fetch their own data', async () => {
  function Row({ id }: { id: string }) {
    const [name, setName] = useState<string>()
    useEffect(() => {
      void Promise.resolve(`User ${id}`).then(setName)
    }, [id])
    return <Text>{name ?? 'Loading'}</Text>
  }

  const source = createSource(['1', '2'])
  await render(
    <List dataSource={source} renderers={{ message: ({ item }) => <Row id={item.data.text} /> }} />,
  )

  expect(await screen.findByText('User 2')).toBeInTheViewTree()
  expect(getTexts()).toEqual(['User 1', 'User 2'])
})

test('isContentEqualByType skips updating equal rows', async () => {
  let renders = 0
  function Row({ text }: { text: string }) {
    renders += 1
    return <Text>{text}</Text>
  }

  const source = new ListDataSource<Types>({
    isContentEqualByType: {
      message: (a, b) => a.data.text.toLowerCase() === b.data.text.toLowerCase(),
    },
  })
  source.replaceData([message('a')])
  await render(
    <List
      dataSource={source}
      renderers={{ message: ({ item }) => <Row text={item.data.text} /> }}
    />,
  )
  const initialRenderCount = renders

  await act(() => source.updateItem(0, { ...message('a'), data: { text: 'A' } }))
  expect(getTexts()).toEqual(['a'])
  expect(renders).toBe(initialRenderCount)

  await act(() => source.updateItem(0, { ...message('a'), data: { text: 'b' } }))
  expect(getTexts()).toEqual(['b'])
})

test('replacing the data with equal content keeps the rows until they rebind', async () => {
  const source = new ListDataSource<Types>({
    isContentEqualByType: {
      message: (a, b) => a.data.text.toLowerCase() === b.data.text.toLowerCase(),
    },
  })
  const item = (key: string, text: string) => ({ ...message(key), data: { text } })
  source.replaceData([item('a', 'a'), item('b', 'b')])
  await render(<Messages source={source} />)

  const sameKeysWithUppercaseText = [item('a', 'A'), item('b', 'B')]
  await act(() => source.replaceData(sameKeysWithUppercaseText))
  expect(getTexts()).toEqual(['a', 'b'])

  await act(() => source.insertItem(0, message('z')))
  expect(getTexts()).toEqual(['z', 'A', 'B'])
})

test('scrolling a list can load more rows', async () => {
  const source = createSource(['a'])
  const onScroll = jest.fn(({ contentOffset }: ScrollEvent) => {
    if (contentOffset.y >= 120) source.insertItem(1, message('b'))
  })

  await render(
    <List
      dataSource={source}
      renderers={{ message: ({ item }) => <Text>{item.data.text}</Text> }}
      onScroll={onScroll}
    />,
  )

  await expect(userEvent.scrollTo(screen.root!, { x: 120 })).rejects.toThrow(
    'scrollTo() expects y for this List.',
  )
  await userEvent.scrollTo(screen.root!, { y: 120 })

  expect(onScroll).toHaveBeenCalledWith({ contentOffset: { x: 0, y: 120 } })
  expect(getTexts()).toEqual(['a', 'b'])
})

test('removing onScroll disconnects the handler and keeps the existing row mounted', async () => {
  const source = createSource(['a'])
  const onScroll = jest.fn()
  const renderers: ListRenderers<Types> = {
    message: ({ item }) => <Text>{item.data.text}</Text>,
  }
  await render(<List dataSource={source} renderers={renderers} onScroll={onScroll} />)
  const row = screen.getByText('a')

  await screen.rerender(<List dataSource={source} renderers={renderers} />)
  await userEvent.scrollTo(screen.root!, { y: 120 })
  expect(onScroll).not.toHaveBeenCalled()
  expect(screen.getByText('a')).toBe(row)

  await act(() => source.updateItem(0, { ...message('a'), data: { text: 'updated' } }))
  expect(screen.getByText('updated')).toBe(row)
})

test('releasing the data source empties the list', async () => {
  const source = createSource(['a', 'b'])
  await render(<Messages source={source} />)

  await act(() => source.release())
  expect(screen.queryAllByText(/.*/)).toHaveLength(0)
})

test('typing into a TextInput inside a row', async () => {
  function EditableRow({ text }: { text: string }) {
    const [value, setValue] = useState(text)
    return (
      <View>
        <TextInput placeholder={`Edit ${text}`} onTextChanged={(change) => setValue(change.text)} />
        <Text>{`Value: ${value}`}</Text>
      </View>
    )
  }

  const source = createSource(['a', 'b'])
  await render(
    <List
      dataSource={source}
      renderers={{ message: ({ item }) => <EditableRow text={item.data.text} /> }}
    />,
  )

  await userEvent.type(screen.getByPlaceholderText('Edit b'), 'Hi')
  expect(screen.getByPlaceholderText('Edit b')).toHaveDisplayValue('Hi')
  expect(getTexts()).toEqual(['Value: a', 'Value: Hi'])
})

test('a list inside a row of another list', async () => {
  type FeedTypes = { carousel: { items: string[] } }
  function Carousel({ items }: { items: string[] }) {
    const [source] = useState(() => createSource(items))
    return <Messages source={source} />
  }

  const feed = new ListDataSource<FeedTypes>()
  feed.replaceData([{ key: 'c', type: 'carousel', data: { items: ['x', 'y'] } }])

  await render(
    <List
      dataSource={feed}
      renderers={{ carousel: ({ item }) => <Carousel items={item.data.items} /> }}
    />,
  )

  const [outer, inner] = screen.container.queryAll((node) => node.type === 'ListView')
  expect(inner?.parent?.parent).toBe(outer)
  expect(screen.getByText('x').parent?.parent).toBe(inner)
  expect(getTexts()).toEqual(['x', 'y'])
})

describe('rows follow the data order', () => {
  function Counter({ text }: { text: string }) {
    const [mounts, setMounts] = useState(0)
    useEffect(() => setMounts((n) => n + 1), [])
    return <Text>{`${text} ${mounts}`}</Text>
  }

  function Counters({ source }: { source: ListDataSource<Types> }) {
    return (
      <List
        dataSource={source}
        renderers={{ message: ({ item }) => <Counter text={item.data.text} /> }}
      />
    )
  }

  test('when inserting before other rows', async () => {
    const source = createSource(['b'])
    await render(<Counters source={source} />)

    await act(() => source.insertItem(0, message('a')))
    expect(getTexts()).toEqual(['a 1', 'b 1'])
  })

  test('when moving a row, which keeps its state', async () => {
    const source = createSource(['a', 'b', 'c'])
    await render(<Counters source={source} />)

    await act(() => source.moveItem(2, 0))
    expect(getTexts()).toEqual(['c 1', 'a 1', 'b 1'])
  })

  test('an adjacent swap only moves one cell container', async () => {
    const source = createSource(['a', 'b', 'c', 'd'])
    const attachCell = jest.fn(attachContainer)
    const root = createRoot({
      textComponentTypes: TEXT_COMPONENT_TYPES,
      createRefValue: (host) =>
        host.type === HOST_LIST_VIEW ? createFakeListView(host, attachCell) : createRefValue(host),
    })
    try {
      await act(() =>
        root.render(
          <RootProviders>
            <Counters source={source} />
          </RootProviders>,
        ),
      )
      const rows = within(root.container)
      const movedCell = rows.getByText('b 1').parent
      attachCell.mockClear()

      await act(() => source.moveItem(1, 0))

      expect(rows.getAllByText(/.*/).map(getTextContent)).toEqual(['b 1', 'a 1', 'c 1', 'd 1'])
      expect(attachCell).toHaveBeenCalledTimes(1)
      expect(attachCell.mock.calls[0]?.[0]).toBe(movedCell)
    } finally {
      await act(() => root.unmount())
    }
  })

  test('when replacing the data in a new order', async () => {
    const source = createSource(['a', 'b', 'c'])
    await render(<Counters source={source} />)

    await act(() => source.replaceData(['c', 'b', 'a', 'd'].map(message)))
    expect(getTexts()).toEqual(['c 1', 'b 1', 'a 1', 'd 1'])
    expect(screen.root!.children).toHaveLength(4)
  })

  test('when removing rows between others', async () => {
    const source = createSource(['a', 'b', 'c'])
    await render(<Counters source={source} />)

    await act(() => source.removeItem(1))
    await act(() => source.insertItem(1, message('x')))
    expect(getTexts()).toEqual(['a 1', 'x 1', 'c 1'])
    expect(screen.root!.children).toHaveLength(3)
  })

  test('after successive reorders, removals and appends', async () => {
    const source = createSource(['a', 'b', 'c', 'd'])
    await render(<Counters source={source} />)

    await act(() => source.replaceData(['c', 'a', 'd', 'b'].map(message)))
    await act(() => source.replaceData(['c', 'd', 'b', 'e'].map(message)))
    expect(getTexts()).toEqual(['c 1', 'd 1', 'b 1', 'e 1'])

    await act(() => source.replaceData(['c', 'e', 'b', 'd'].map(message)))
    expect(getTexts()).toEqual(['c 1', 'e 1', 'b 1', 'd 1'])
  })
})
