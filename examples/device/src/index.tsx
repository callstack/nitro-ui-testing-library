import { registerApp, Text, View } from 'nitro-ui-renderer'

registerApp(App)

function App() {
  return (
    <View layout={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>Run the tests with `bun run test:ios` or `bun run test:android`.</Text>
    </View>
  )
}
