import { Text, useColorScheme, View } from 'nitro-ui-renderer'

type ThemedCardProps = {
  title: string
}

export function ThemedCard({ title }: ThemedCardProps) {
  const dark = useColorScheme() === 'dark'
  return (
    <View
      style={{ background: dark ? 0x1c1c1eff : 0xffffffff, cornerRadius: 12 }}
      layout={{ padding: 16 }}
    >
      <Text color={dark ? 'white' : 'black'}>{title}</Text>
    </View>
  )
}
