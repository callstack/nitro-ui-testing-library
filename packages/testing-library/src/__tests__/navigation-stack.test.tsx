import {
  createStackNavigator,
  NavigationContainer,
  type StackNavigationProp,
  useNavigation,
} from 'nitro-ui-navigation'
import {
  List,
  createListDataSource,
  TapGestureRecognizer,
  Text,
  TextInput,
  View,
} from 'nitro-ui-renderer'
import { type ComponentType, useEffect, useMemo, useRef, useState } from 'react'

import { device, render, screen, userEvent, within, type TestInstance } from '..'

type Routes = { Home: undefined; Details: undefined; Nested: undefined }
type InnerRoutes = { First: undefined; Second: undefined }

const Stack = createStackNavigator<Routes>()
const InnerStack = createStackNavigator<InnerRoutes>()

function Button({ title, onPress }: { title: string; onPress: () => void }) {
  const onPressRef = useRef(onPress)
  useEffect(() => {
    onPressRef.current = onPress
  })
  const tap = useMemo(() => {
    const recognizer = new TapGestureRecognizer()
    recognizer.onTap = () => onPressRef.current()
    return recognizer
  }, [])
  return (
    <View gestureRecognizers={[tap]}>
      <Text>{title}</Text>
    </View>
  )
}

function HomeScreen() {
  const navigation = useNavigation<StackNavigationProp<Routes>>()
  const [count, setCount] = useState(0)
  return (
    <View>
      <Text>Home content</Text>
      <Text>{`Count: ${count}`}</Text>
      <Button title="Increment" onPress={() => setCount((count) => count + 1)} />
      <Button title="Open details" onPress={() => navigation.navigate('Details')} />
      <Button title="Open nested" onPress={() => navigation.navigate('Nested')} />
      <TextInput placeholder="Search" />
    </View>
  )
}

function DetailsScreen() {
  return <Text>Details content</Text>
}

function App({ details = DetailsScreen }: { details?: ComponentType }) {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Details" component={details} />
        <Stack.Screen name="Nested" component={NestedStack} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}

function NestedStack() {
  return (
    <InnerStack.Navigator>
      <InnerStack.Screen name="First" component={FirstScreen} />
      <InnerStack.Screen name="Second" component={SecondScreen} />
    </InnerStack.Navigator>
  )
}

function FirstScreen() {
  const navigation = useNavigation<StackNavigationProp<InnerRoutes>>()
  return (
    <View>
      <Text>First content</Text>
      <Button title="Open second" onPress={() => navigation.navigate('Second')} />
    </View>
  )
}

function SecondScreen() {
  return <Text>Second content</Text>
}

function getScreenHost(element: TestInstance): TestInstance {
  let node: TestInstance | null = element
  while (node != null && node.type !== 'NavigationScreen') node = node.parent
  if (node == null) throw new Error('Expected the element to be on a screen.')
  return node
}

test('renders the first route, without warnings', async () => {
  const error = jest.spyOn(console, 'error')
  const warn = jest.spyOn(console, 'warn')
  try {
    await render(<App />)

    expect(screen.getByText('Home content')).toBeMounted()
    expect(screen.queryByText('Details content')).toBeNull()
    // The other routes aren't rendered at all, not just hidden.
    expect(screen.root!.children).toHaveLength(1)
    const json = JSON.stringify(screen.toJSON())
    expect(json).not.toContain('Details content')
    expect(json).not.toContain('First content')
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  } finally {
    error.mockRestore()
    warn.mockRestore()
  }
})

test('renders a NavigationStack host with a NavigationScreen per route', async () => {
  await render(<App />)
  await userEvent.tap(screen.getByText('Open details'))

  const stack = screen.root!
  expect(stack.type).toBe('NavigationStack')
  expect(stack.children.map((child) => (child as TestInstance).props.title)).toEqual([
    'Home',
    'Details',
  ])
})

test('navigating hides the previous screen from queries, not from toJSON()', async () => {
  await render(<App />)

  await userEvent.tap(screen.getByText('Open details'))

  expect(screen.getByText('Details content')).toBeMounted()
  expect(screen.queryByText('Home content')).toBeNull()
  expect(screen.queryAllByText(/content/)).toHaveLength(1)
  expect(screen.queryByPlaceholderText('Search')).toBeNull()
  const json = JSON.stringify(screen.toJSON())
  expect(json).toContain('Home content')
  expect(json).toContain('Details content')
})

test('goBack() returns to the previous screen with its state', async () => {
  await render(<App />)
  await userEvent.tap(screen.getByText('Increment'))
  await userEvent.tap(screen.getByText('Open details'))

  await userEvent.goBack()

  expect(screen.getByText('Home content')).toBeMounted()
  expect(screen.getByText('Count: 1')).toBeMounted()
  expect(screen.queryByText('Details content')).toBeNull()
})

test('goBack() throws on a stack with one screen', async () => {
  await render(<App />)

  await expect(userEvent.goBack()).rejects.toThrow(
    'goBack() found no stack with a screen to go back to',
  )
})

test('goBack() throws when nothing rendered has a stack', async () => {
  await render(<Text>No navigation</Text>)

  await expect(userEvent.goBack()).rejects.toThrow(
    'goBack() found no stack navigator in the rendered app.',
  )
})

test('userEvent throws for elements kept from a popped screen', async () => {
  let detailsTaps = 0
  function TappableDetails() {
    return <Button title="Like" onPress={() => detailsTaps++} />
  }

  await render(<App details={TappableDetails} />)
  await userEvent.tap(screen.getByText('Open details'))
  const like = screen.getByText('Like')

  await userEvent.goBack()

  await expect(userEvent.tap(like)).rejects.toThrow(
    "tap() can't reach the \"Text\" element: it's on a screen that isn't focused.",
  )
  expect(detailsTaps).toBe(0)
})

test('goBack() keeps a screen whose beforeRemove prevents leaving', async () => {
  let preventedRemovals = 0
  function GuardedDetails() {
    const navigation = useNavigation<StackNavigationProp<Routes>>()
    useEffect(
      () =>
        navigation.addListener('beforeRemove', (event) => {
          preventedRemovals++
          event.preventDefault()
        }),
      [navigation],
    )
    return <Text>Unsaved changes</Text>
  }

  await render(<App details={GuardedDetails} />)
  await userEvent.tap(screen.getByText('Open details'))

  await userEvent.goBack()

  expect(preventedRemovals).toBe(1)
  expect(screen.getByText('Unsaved changes')).toBeMounted()
  expect(screen.queryByText('Home content')).toBeNull()
})

test('goBack() pops a nested stack first, then the stack around it', async () => {
  await render(<App />)
  await userEvent.tap(screen.getByText('Open nested'))
  await userEvent.tap(screen.getByText('Open second'))
  expect(screen.getByText('Second content')).toBeMounted()

  await userEvent.goBack()
  expect(screen.getByText('First content')).toBeMounted()
  expect(screen.queryByText('Second content')).toBeNull()

  await userEvent.goBack()
  expect(screen.getByText('Home content')).toBeMounted()
  expect(screen.queryByText('First content')).toBeNull()
})

test('goBack() throws when stacks that can go back sit side by side', async () => {
  await render(
    <View>
      <App />
      <NavigationContainer>
        <NestedStack />
      </NavigationContainer>
    </View>,
  )
  const [openDetails, openSecond] = [
    screen.getByText('Open details'),
    screen.getByText('Open second'),
  ]
  await userEvent.tap(openDetails)
  await userEvent.tap(openSecond)
  expect(screen.getByText('Details content')).toBeMounted()
  expect(screen.getByText('Second content')).toBeMounted()

  await expect(userEvent.goBack()).rejects.toThrow('not nested in one another')
  expect(screen.getByText('Details content')).toBeMounted()
  expect(screen.getByText('Second content')).toBeMounted()
})

test('findBy and waitFor see the screen after navigating', async () => {
  await render(<App />)

  await userEvent.tap(screen.getByText('Open details'))

  expect(await screen.findByText('Details content')).toBeMounted()
})

test('within() an element on a hidden screen finds nothing', async () => {
  await render(<App />)
  const home = getScreenHost(screen.getByText('Home content'))
  expect(within(home).getByText('Count: 0')).toBeMounted()

  await userEvent.tap(screen.getByText('Open details'))

  expect(within(home).queryByText('Count: 0')).toBeNull()
})

test("a failed query says when the element is on a screen that isn't focused", async () => {
  await render(<App />)
  await userEvent.tap(screen.getByText('Open details'))

  expect(() => screen.getByText('Home content')).toThrow(
    "A matching element exists on a screen that isn't focused.",
  )
  expect(() => screen.getByText('Nowhere')).not.toThrow("screen that isn't focused")
  await expect(screen.findByText('Home content', {}, { timeout: 50 })).rejects.toThrow(
    "A matching element exists on a screen that isn't focused.",
  )
})

test('userEvent throws for elements kept from a screen that is no longer focused', async () => {
  await render(<App />)
  const increment = screen.getByText('Increment')
  const search = screen.getByPlaceholderText('Search')

  await userEvent.tap(screen.getByText('Open details'))

  await expect(userEvent.tap(increment)).rejects.toThrow(
    "tap() can't reach the \"Text\" element: it's on a screen that isn't focused.",
  )
  await expect(userEvent.type(search, 'Hi')).rejects.toThrow(
    "type() can't reach the \"TextInput\" element: it's on a screen that isn't focused.",
  )

  await userEvent.goBack()
  await userEvent.tap(increment)
  expect(screen.getByText('Count: 1')).toBeMounted()
})

test('scrollTo and pullToRefresh throw for lists on a hidden screen', async () => {
  function Feed() {
    const navigation = useNavigation<StackNavigationProp<Routes>>()
    const [dataSource] = useState(() => {
      const source = createListDataSource<{ row: { title: string } }>()
      source.replaceData([{ key: 'row', type: 'row', data: { title: 'Feed row' } }])
      return source
    })
    return (
      <View>
        <List
          dataSource={dataSource}
          refreshControl={{ refreshing: false, onRefresh: () => {} }}
          renderers={{ row: ({ item }) => <Text>{item.data.title}</Text> }}
        />
        <Button title="Open details" onPress={() => navigation.navigate('Details')} />
      </View>
    )
  }

  await render(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Home" component={Feed} />
        <Stack.Screen name="Details" component={DetailsScreen} />
      </Stack.Navigator>
    </NavigationContainer>,
  )
  const list = (await screen.findByText('Feed row')).parent!.parent!
  await userEvent.tap(screen.getByText('Open details'))

  await expect(userEvent.scrollTo(list, { y: 100 })).rejects.toThrow(
    "scrollTo() can't reach the \"ListView\" element: it's on a screen that isn't focused.",
  )
  await expect(userEvent.pullToRefresh(list)).rejects.toThrow(
    "pullToRefresh() can't reach the \"ListView\" element: it's on a screen that isn't focused.",
  )
})

test('scrollTo and pullToRefresh stop when the list navigates away mid-gesture', async () => {
  const offsets: number[] = []
  let refreshes = 0
  function Feed() {
    const navigation = useNavigation<StackNavigationProp<Routes>>()
    const [dataSource] = useState(() => {
      const source = createListDataSource<{ row: { title: string } }>()
      source.replaceData([{ key: 'row', type: 'row', data: { title: 'Feed row' } }])
      return source
    })
    return (
      <List
        dataSource={dataSource}
        refreshControl={{ refreshing: false, onRefresh: () => refreshes++ }}
        onScroll={({ contentOffset }) => {
          offsets.push(contentOffset.y)
          if (
            (contentOffset.y >= 150 || contentOffset.y <= -80) &&
            navigation.getState().index === 0
          ) {
            navigation.navigate('Details')
          }
        }}
        renderers={{ row: ({ item }) => <Text>{item.data.title}</Text> }}
      />
    )
  }

  await render(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Home" component={Feed} />
        <Stack.Screen name="Details" component={DetailsScreen} />
      </Stack.Navigator>
    </NavigationContainer>,
  )
  const list = (await screen.findByText('Feed row')).parent!.parent!

  await userEvent.scrollTo(list, { y: 300, steps: 3 })
  expect(offsets).toEqual([100, 200])
  expect(screen.getByText('Details content')).toBeMounted()

  await userEvent.goBack()
  offsets.length = 0
  await userEvent.pullToRefresh(list, { distance: 120, steps: 3 })
  expect(refreshes).toBe(0)
  expect(offsets).not.toContain(-120)
  expect(offsets).toContain(-80)
})

test("a screen's size follows the device", async () => {
  await render(<App />)
  const home = getScreenHost(screen.getByText('Home content'))
  expect(home).toHaveProp('layout', expect.objectContaining({ width: 402, height: 874 }))

  await device.setSize({ width: 874, height: 402 })

  expect(home).toHaveProp('layout', expect.objectContaining({ width: 874, height: 402 }))
})

test('cleanup unmounts the navigator', async () => {
  const { unmount } = await render(<App />)
  await userEvent.tap(screen.getByText('Open details'))

  await unmount()

  expect(screen.toJSON()).toBeNull()
})
