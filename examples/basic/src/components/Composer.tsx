import { Text, TextInput, useKeyboardInset, useSafeAreaInsets, View } from 'nitro-ui-renderer'

import { Button } from './Button'

type ComposerProps = {
  onSend: () => void
}

export function Composer({ onSend }: ComposerProps) {
  const { bottom } = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()

  return (
    <View
      layout={{ flexDirection: 'row', gap: 8, padding: 8, paddingBottom: bottom + keyboardInset }}
    >
      <TextInput placeholder="Message" layout={{ flex: 1 }} />
      <Button title="Send" onPress={onSend} />
      {keyboardInset > 0 ? <Text>Keyboard shown</Text> : null}
    </View>
  )
}
