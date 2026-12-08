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

test('pulls past the top, refreshes, then springs back', async () => {
  const { offsets, refreshedAt } = await renderTrackedFeed()

  await userEvent.pullToRefresh(screen.root!)

  expect(offsets.map(Math.round)).toEqual([-40, -80, -120, -80, -40, 0])
  expect(refreshedAt()).toBe(-120)
})

test('scrolls back to the top before pulling', async () => {
  const { offsets, refreshedAt } = await renderTrackedFeed()
  await userEvent.scrollTo(screen.root!, { y: 900, steps: 1 })
  offsets.length = 0

  await userEvent.pullToRefresh(screen.root!, { distance: 60, steps: 2 })

  expect(offsets.map(Math.round)).toEqual([450, 0, -30, -60, -30, 0])
  expect(refreshedAt()).toBe(-60)
})

test('distance 0 refreshes without overscrolling', async () => {
  const { offsets, refreshedAt } = await renderTrackedFeed()

  await userEvent.pullToRefresh(screen.root!, { distance: 0 })
  expect(offsets).toEqual([])
  expect(refreshedAt()).toBe(0)

  await userEvent.scrollTo(screen.root!, { y: 900, steps: 1 })
  await userEvent.pullToRefresh(screen.root!, { distance: 0, steps: 1 })
  expect(offsets).toEqual([900, 0])
  expect(refreshedAt()).toBe(0)
})

test('throws for an invalid distance or steps', async () => {
  await render(<Feed />)

  await expect(userEvent.pullToRefresh(screen.root!, { distance: -10 })).rejects.toThrow(
    'pullToRefresh() expects distance to be a finite number of 0 or more.',
  )
  await expect(userEvent.pullToRefresh(screen.root!, { steps: 0 })).rejects.toThrow(
    'pullToRefresh() expects steps to be a positive safe integer.',
  )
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

test('cancels the pull if an ancestor starts blocking touches', async () => {
  const offsets: number[] = []
  const onRefresh = jest.fn()

  function BlockingFeed() {
    const [enabled, setEnabled] = useState(true)
    return (
      <View isUserInteractionEnabled={enabled}>
        <Feed
          onScroll={({ contentOffset }) => {
            offsets.push(contentOffset.y)
            setEnabled(false)
          }}
          refreshControl={{ onRefresh, refreshing: false }}
        />
      </View>
    )
  }

  await render(<BlockingFeed />)

  await userEvent.pullToRefresh(screen.getByText('Feed row').parent!.parent!)

  expect(onRefresh).not.toHaveBeenCalled()
  expect(offsets.map(Math.round)).toEqual([-40, -27, -13, 0])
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

test('throws when the list is inside a detached subtree', async () => {
  const onRefresh = jest.fn()
  await render(
    <View>
      <Feed refreshControl={{ onRefresh, refreshing: false }} />
    </View>,
  )
  const list = screen.getByText('Feed row').parent!.parent!

  await screen.rerender(<Text>Removed</Text>)

  await expect(userEvent.pullToRefresh(list)).rejects.toThrow(
    'pullToRefresh() could not find a mounted native ListView.',
  )
  expect(onRefresh).not.toHaveBeenCalled()
})

test('cancels the pull if the list is removed while scrolling', async () => {
  const onRefresh = jest.fn()
  const onScroll = jest.fn()

  function RemovableFeed() {
    const [visible, setVisible] = useState(true)
    return visible ? (
      <View>
        <Feed
          onScroll={() => {
            onScroll()
            setVisible(false)
          }}
          refreshControl={{ onRefresh, refreshing: false }}
        />
      </View>
    ) : (
      <Text>Removed</Text>
    )
  }

  await render(<RemovableFeed />)
  const list = screen.getByText('Feed row').parent!.parent!

  await userEvent.pullToRefresh(list)

  expect(onScroll).toHaveBeenCalledTimes(1)
  expect(onRefresh).not.toHaveBeenCalled()
})

async function renderTrackedFeed() {
  const offsets: number[] = []
  let offset = 0
  let refreshedAt: number | undefined
  await render(
    <Feed
      onScroll={(event) => {
        offset = event.contentOffset.y
        offsets.push(offset)
      }}
      refreshControl={{ onRefresh: () => (refreshedAt = offset), refreshing: false }}
    />,
  )

  return { offsets, refreshedAt: () => refreshedAt }
}
