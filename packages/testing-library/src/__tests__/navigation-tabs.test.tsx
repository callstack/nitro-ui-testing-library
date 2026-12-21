import {
  createBottomTabNavigator,
  createStackNavigator,
  NavigationContainer,
  type StackNavigationProp,
  useNavigation,
} from 'nitro-ui-navigation'
import { TapGestureRecognizer, Text, View } from 'nitro-ui-renderer'
import { useEffect, useMemo, useRef, useState } from 'react'

import { render, screen, userEvent } from '..'

type TabRoutes = { Home: undefined; Explore: undefined; Settings: undefined }
type StackRoutes = { Tabs: undefined; Profile: undefined; Feed: undefined; Post: undefined }

const Tab = createBottomTabNavigator<TabRoutes>()
const Stack = createStackNavigator<StackRoutes>()
const FeedTab = createBottomTabNavigator<{ Posts: undefined; Search: undefined }>()
const OuterTab = createBottomTabNavigator<{ Main: undefined; Other: undefined }>()

let exploreMounts = 0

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
  const [count, setCount] = useState(0)
  return (
    <View>
      <Text>Home content</Text>
      <Text>{`Count: ${count}`}</Text>
      <Button title="Increment" onPress={() => setCount((count) => count + 1)} />
    </View>
  )
}

function ExploreScreen() {
  useEffect(() => {
    exploreMounts++
  }, [])
  return <Text>Explore content</Text>
}

function SettingsScreen() {
  return <Text>Settings content</Text>
}

function ProfileScreen() {
  return <Text>Profile content</Text>
}

function PostScreen() {
  return <Text>Post content</Text>
}

function SearchScreen() {
  return <Text>Search content</Text>
}

function OtherScreen() {
  return <Text>Other content</Text>
}

function Tabs() {
  return (
    <Tab.Navigator>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: 'Preferences' }} />
    </Tab.Navigator>
  )
}

function App() {
  return (
    <NavigationContainer>
      <Tabs />
    </NavigationContainer>
  )
}

/** Runs `run`, then checks it logged no errors or warnings. */
async function expectNoConsoleProblems(run: () => Promise<void>) {
  const error = jest.spyOn(console, 'error')
  const warn = jest.spyOn(console, 'warn')
  try {
    await run()
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  } finally {
    error.mockRestore()
    warn.mockRestore()
  }
}

beforeEach(() => {
  exploreMounts = 0
})

test('renders the first tab, without warnings', async () => {
  await expectNoConsoleProblems(async () => {
    await render(<App />)

    expect(screen.root!.type).toBe('NavigationTabs')
    expect(screen.getByText('Home content')).toBeMounted()
    expect(screen.queryByText('Explore content')).toBeNull()
  })
})

test('selectTab() shows the tab, mounting it on first selection', async () => {
  await render(<App />)
  expect(exploreMounts).toBe(0)

  await userEvent.selectTab('Explore')

  expect(screen.getByText('Explore content')).toBeMounted()
  expect(screen.queryByText('Home content')).toBeNull()
  expect(exploreMounts).toBe(1)
})

test('selecting a tab again keeps its state', async () => {
  await render(<App />)
  await userEvent.tap(screen.getByText('Increment'))
  await userEvent.selectTab('Explore')

  await userEvent.selectTab('Home')

  expect(screen.getByText('Count: 1')).toBeMounted()
  expect(screen.queryByText('Explore content')).toBeNull()
  expect(JSON.stringify(screen.toJSON())).toContain('Explore content')
  expect(exploreMounts).toBe(1)
})

test('selecting the selected tab is allowed', async () => {
  await render(<App />)

  await userEvent.selectTab('Home')

  expect(screen.getByText('Home content')).toBeMounted()
})

test('selectTab() matches options.title, with text match options', async () => {
  await render(<App />)

  await userEvent.selectTab('prefer', { exact: false })

  expect(screen.getByText('Settings content')).toBeMounted()
})

test('selectTab() throws for an unknown title, listing the visible tabs', async () => {
  await render(<App />)

  await expect(userEvent.selectTab('Profile')).rejects.toThrow(
    'selectTab() found no tab with title: Profile\n\nVisible tabs: "Home", "Explore", "Preferences"',
  )
})

test('selectTab() throws when several tabs match', async () => {
  await render(<App />)

  await expect(userEvent.selectTab(/e/)).rejects.toThrow(
    'selectTab() found multiple tabs with title: /e/',
  )
})

test('selectTab() throws when there are no tabs', async () => {
  await render(<Text>No navigation</Text>)

  await expect(userEvent.selectTab('Home')).rejects.toThrow('No tab bar is visible.')
})

test('tabs inside a stack are hidden under a pushed screen', async () => {
  function TabsWithProfile() {
    const navigation = useNavigation<StackNavigationProp<StackRoutes>>()
    return (
      <View>
        <Button title="Open profile" onPress={() => navigation.navigate('Profile')} />
        <Tabs />
      </View>
    )
  }

  await expectNoConsoleProblems(async () => {
    await render(
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Tabs" component={TabsWithProfile} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
        </Stack.Navigator>
      </NavigationContainer>,
    )
    await userEvent.selectTab('Explore')
    expect(screen.getByText('Explore content')).toBeMounted()

    await userEvent.tap(screen.getByText('Open profile'))

    expect(screen.getByText('Profile content')).toBeMounted()
    expect(screen.queryByText('Explore content')).toBeNull()
    await expect(userEvent.selectTab('Home')).rejects.toThrow('No tab bar is visible.')

    await userEvent.goBack()
    expect(screen.getByText('Explore content')).toBeMounted()
    await userEvent.selectTab('Home')
    expect(screen.getByText('Home content')).toBeMounted()
  })
})

test('a stack inside a tab is visible only while its tab is selected', async () => {
  function FeedScreen() {
    const navigation = useNavigation<StackNavigationProp<StackRoutes>>()
    return <Button title="Open post" onPress={() => navigation.navigate('Post')} />
  }

  function FeedStack() {
    return (
      <Stack.Navigator>
        <Stack.Screen name="Feed" component={FeedScreen} />
        <Stack.Screen name="Post" component={PostScreen} />
      </Stack.Navigator>
    )
  }

  await expectNoConsoleProblems(async () => {
    await render(
      <NavigationContainer>
        <FeedTab.Navigator>
          <FeedTab.Screen name="Posts" component={FeedStack} />
          <FeedTab.Screen name="Search" component={SearchScreen} />
        </FeedTab.Navigator>
      </NavigationContainer>,
    )
    await userEvent.tap(screen.getByText('Open post'))
    expect(screen.getByText('Post content')).toBeMounted()

    await userEvent.selectTab('Search')

    expect(screen.getByText('Search content')).toBeMounted()
    expect(screen.queryByText('Post content')).toBeNull()
    await expect(userEvent.goBack()).rejects.toThrow(
      'goBack() found no stack navigator on the focused screens',
    )

    await userEvent.selectTab('Posts')
    expect(screen.getByText('Post content')).toBeMounted()
    await userEvent.goBack()
    expect(screen.getByText('Open post')).toBeMounted()
  })
})

test('selectTab() sees only the visible tab bar of nested tabs', async () => {
  await render(
    <NavigationContainer>
      <OuterTab.Navigator>
        <OuterTab.Screen name="Main" component={Tabs} />
        <OuterTab.Screen name="Other" component={OtherScreen} />
      </OuterTab.Navigator>
    </NavigationContainer>,
  )
  await userEvent.selectTab('Explore')
  expect(screen.getByText('Explore content')).toBeMounted()

  await userEvent.selectTab('Other')

  expect(screen.getByText('Other content')).toBeMounted()
  await expect(userEvent.selectTab('Explore')).rejects.toThrow(
    'selectTab() found no tab with title: Explore\n\nVisible tabs: "Main", "Other"',
  )
})

test('selectTab() picks the inner tab bar for a title both tab bars have', async () => {
  const InnerTab = createBottomTabNavigator<{ Settings: undefined; Profile: undefined }>()
  const NestedTab = createBottomTabNavigator<{ Home: undefined; Settings: undefined }>()

  function Inner() {
    return (
      <InnerTab.Navigator>
        <InnerTab.Screen name="Profile" component={ProfileScreen} />
        <InnerTab.Screen name="Settings" component={SettingsScreen} />
      </InnerTab.Navigator>
    )
  }

  await render(
    <NavigationContainer>
      <NestedTab.Navigator>
        <NestedTab.Screen name="Home" component={Inner} />
        <NestedTab.Screen name="Settings" component={OtherScreen} />
      </NestedTab.Navigator>
    </NavigationContainer>,
  )

  await userEvent.selectTab('Settings')

  expect(screen.getByText('Settings content')).toBeMounted()
  expect(screen.queryByText('Other content')).toBeNull()
})
