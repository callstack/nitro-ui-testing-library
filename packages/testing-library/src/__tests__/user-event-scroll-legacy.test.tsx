import { ScrollView, Text, View } from 'nitro-ui-renderer'
import { useState } from 'react'

import { render, screen, userEvent } from '..'

test('updates the screen through ScrollView onScroll', async () => {
  function Position() {
    const [label, setLabel] = useState('')
    return (
      <ScrollView onScroll={({ contentOffset: { x, y } }) => setLabel(`${x}, ${y}`)}>
        <Text>{label}</Text>
      </ScrollView>
    )
  }
  await render(<Position />)

  await userEvent.scroll(screen.root!, { offset: { x: 64, y: -12 } })

  expect(screen.getByText('64, -12')).toBeMounted()
})

test('uses the latest scroll handler', async () => {
  const first = jest.fn()
  const second = jest.fn()
  await render(<ScrollView onScroll={first} />)

  await screen.rerender(<ScrollView onScroll={second} />)
  await userEvent.scroll(screen.root!, { offset: { x: 5, y: 10 } })

  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledWith({ contentOffset: { x: 5, y: 10 } })
})

test('does nothing when touches are blocked', async () => {
  const onScroll = jest.fn()
  await render(
    <View isUserInteractionEnabled={false}>
      <ScrollView onScroll={onScroll}>
        <Text>Scroll content</Text>
      </ScrollView>
    </View>,
  )

  await userEvent.scroll(screen.getByText('Scroll content').parent!, { offset: { x: 0, y: 10 } })

  expect(onScroll).not.toHaveBeenCalled()
})

test('throws for elements other than List and ScrollView', async () => {
  await render(<Text>Plain text</Text>)

  await expect(
    userEvent.scroll(screen.getByText('Plain text'), { offset: { x: 0, y: 10 } }),
  ).rejects.toThrow('scroll() works only with List and ScrollView elements, got: Text')
})
