import { createListDataSource, List, type ListProps, Text, View } from 'nitro-ui-renderer'
import { useState } from 'react'

import { render, screen, userEvent } from '..'

type Items = { row: { title: string } }
type FeedProps = Pick<ListProps<Items>, 'horizontal' | 'onScroll' | 'refreshControl'>

function Feed(props: FeedProps) {
  const [dataSource] = useState(() => {
    const source = createListDataSource<Items>()
    source.replaceData([{ key: 'row', type: 'row', data: { title: 'Feed row' } }])
    return source
  })
  return (
    <List
      {...props}
      dataSource={dataSource}
      renderers={{ row: ({ item }) => <Text>{item.data.title}</Text> }}
    />
  )
}

test('pulling to refresh updates the app', async () => {
  function RefreshableFeed() {
    const [refreshing, setRefreshing] = useState(false)
    return (
      <View>
        <Feed refreshControl={{ refreshing, onRefresh: () => setRefreshing(true) }} />
        <Text>{refreshing ? 'Refreshing' : 'Ready'}</Text>
      </View>
    )
  }

  await render(<RefreshableFeed />)

  await userEvent.pullToRefresh(screen.getByText('Feed row').parent!.parent!)

  expect(screen.getByText('Refreshing')).toBeMounted()
})

test('uses the current refresh handler and stops after the control is removed', async () => {
  const first = jest.fn()
  const second = jest.fn()
  await render(<Feed refreshControl={{ onRefresh: first, refreshing: false }} />)
  const list = screen.root!

  await screen.rerender(<Feed refreshControl={{ onRefresh: second, refreshing: false }} />)
  await userEvent.pullToRefresh(list)
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledTimes(1)

  await screen.rerender(<Feed />)
  await userEvent.pullToRefresh(list)
  expect(second).toHaveBeenCalledTimes(1)
})

test('takes effect once the current refresh finishes', async () => {
  const onRefresh = jest.fn()
  await render(<Feed refreshControl={{ onRefresh, refreshing: true }} />)

  await userEvent.pullToRefresh(screen.root!)
  expect(onRefresh).not.toHaveBeenCalled()

  await screen.rerender(<Feed refreshControl={{ onRefresh, refreshing: false }} />)
  await userEvent.pullToRefresh(screen.root!)
  expect(onRefresh).toHaveBeenCalledTimes(1)
})

test('scrolls back to the top before refreshing', async () => {
  const offsets: number[] = []
  let refreshedAt: number | undefined
  await render(
    <Feed
      onScroll={(event) => offsets.push(event.contentOffset.y)}
      refreshControl={{ onRefresh: () => (refreshedAt = offsets.at(-1)), refreshing: false }}
    />,
  )

  await userEvent.scrollTo(screen.root!, { y: 900, steps: 1 })
  await userEvent.pullToRefresh(screen.root!)

  expect(offsets.map(Math.round)).toEqual([900, 600, 300, 0])
  expect(refreshedAt).toBe(0)
})

test('ignores a pull on a horizontal list', async () => {
  const onRefresh = jest.fn()
  await render(<Feed horizontal refreshControl={{ onRefresh, refreshing: false }} />)

  await userEvent.pullToRefresh(screen.root!)

  expect(onRefresh).not.toHaveBeenCalled()
})

test('ignores a pull when an ancestor blocks touches', async () => {
  const onRefresh = jest.fn()
  await render(
    <View isUserInteractionEnabled={false}>
      <Feed refreshControl={{ onRefresh, refreshing: false }} />
    </View>,
  )

  await userEvent.pullToRefresh(screen.getByText('Feed row').parent!.parent!)

  expect(onRefresh).not.toHaveBeenCalled()
})

test('throws for elements other than List', async () => {
  await render(<Feed />)

  await expect(userEvent.pullToRefresh(screen.getByText('Feed row'))).rejects.toThrow(
    'pullToRefresh() works only with List elements, got: Text',
  )
})

test('throws when the list is unmounted', async () => {
  await render(<Feed />)
  const list = screen.root!

  await screen.unmount()

  await expect(userEvent.pullToRefresh(list)).rejects.toThrow(
    'pullToRefresh() could not find a mounted native ListView.',
  )
})
