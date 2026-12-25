import { Text, useViewSize, View } from 'nitro-ui-renderer'

/** A label that gets shorter when its view is narrow. */
export function SaveLabel() {
  const { ref, size } = useViewSize()
  return (
    <View ref={ref} layout={{ height: 44 }}>
      {size !== undefined && <Text>{size.width < 320 ? 'Save' : 'Save changes'}</Text>}
    </View>
  )
}
