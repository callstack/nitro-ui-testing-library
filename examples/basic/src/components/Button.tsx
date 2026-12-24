import { TapGestureRecognizer, Text, View } from 'nitro-ui-renderer'
import { useEffect, useMemo, useRef } from 'react'

type ButtonProps = {
  title: string
  onPress: () => void
  disabled?: boolean
}

/** A tappable label. Disabled buttons ignore taps. */
export function Button({ title, onPress, disabled = false }: ButtonProps) {
  const latestOnPress = useRef(onPress)
  useEffect(() => {
    latestOnPress.current = onPress
  }, [onPress])
  const tap = useMemo(() => {
    const recognizer = new TapGestureRecognizer()
    recognizer.onTap = () => latestOnPress.current()
    return recognizer
  }, [])

  return (
    <View
      gestureRecognizers={[tap]}
      isUserInteractionEnabled={!disabled}
      style={{ cornerRadius: 8, background: disabled ? 0xccccccff : 0x0a84ffff }}
      layout={{ paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' }}
    >
      <Text color="white">{title}</Text>
    </View>
  )
}
