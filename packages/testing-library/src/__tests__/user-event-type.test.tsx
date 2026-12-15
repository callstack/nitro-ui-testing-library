import { Text, TextInput, type TextInputRef, View } from 'nitro-ui-renderer'
import { createRef, useState } from 'react'

import type { MockTextInputRef } from '../helpers/mock-text-input-ref'
import { render, screen, userEvent } from '..'

test('types one character at a time', async () => {
  const changes: string[] = []
  await render(<TextInput placeholder="Name" onTextChanged={({ text }) => changes.push(text)} />)
  const input = screen.getByPlaceholderText('Name')

  await userEvent.type(input, 'Ada')

  expect(changes).toEqual(['A', 'Ad', 'Ada'])
  expect(input).toHaveDisplayValue('Ada')
})

test('updates the screen through onTextChanged', async () => {
  function Greeting() {
    const [name, setName] = useState('')
    return (
      <View>
        <TextInput placeholder="Name" onTextChanged={({ text }) => setName(text)} />
        <Text>{`Hello, ${name}`}</Text>
      </View>
    )
  }

  await render(<Greeting />)

  await userEvent.type(screen.getByPlaceholderText('Name'), 'Grace')
  expect(screen.getByText('Hello, Grace')).toBeInTheViewTree()
})

test('appends to the existing text and keeps the input focused', async () => {
  const ref = createRef<TextInputRef>()
  await render(<TextInput ref={ref} placeholder="Name" defaultValue="Ada " />)
  const input = screen.getByPlaceholderText('Name')

  await userEvent.type(input, 'Lovelace')

  expect(input).toHaveDisplayValue('Ada Lovelace')
  expect(ref.current!.isFocused).toBe(true)
  expect(ref.current!.selectedTextRange).toEqual({ start: 12, end: 12 })
})

test('replaces the selected text of a focused input', async () => {
  const ref = createRef<TextInputRef>()
  await render(<TextInput ref={ref} placeholder="Name" defaultValue="Ada Lovelace" />)
  // NitroUI apps can't set the selection, so select through the mock, as a
  // user dragging over the text would.
  const input = ref.current as unknown as MockTextInputRef
  input.focus()
  input.testOnly_select({ start: 0, end: 3 })

  await userEvent.type(screen.getByPlaceholderText('Name'), 'Augusta')
  expect(screen.getByPlaceholderText('Name')).toHaveDisplayValue('Augusta Lovelace')
})

test('onBeforeTextChange can change or reject edits', async () => {
  const changes: string[] = []
  await render(
    <TextInput
      placeholder="Code"
      onBeforeTextChange={({ text, proposedText }) =>
        /^[a-z]*$/i.test(proposedText) ? proposedText.toUpperCase() : text
      }
      onTextChanged={({ text }) => changes.push(text)}
    />,
  )

  await userEvent.type(screen.getByPlaceholderText('Code'), 'ab1c')

  // The digit is rejected, so it reports no change.
  expect(changes).toEqual(['A', 'AB', 'ABC'])
  expect(screen.getByPlaceholderText('Code')).toHaveDisplayValue('ABC')
})

test('reports selection changes', async () => {
  const selections: unknown[] = []
  await render(
    <TextInput
      placeholder="Name"
      onSelectionChanged={({ selectedTextRange }) => selections.push(selectedTextRange)}
    />,
  )

  await userEvent.type(screen.getByPlaceholderText('Name'), 'ab')
  expect(selections).toEqual([
    { start: 0, end: 0 },
    { start: 1, end: 1 },
    { start: 2, end: 2 },
  ])
})

test('supports {Backspace} and {Enter}', async () => {
  await render(
    <View>
      <TextInput placeholder="Title" />
      <TextInput placeholder="Notes" multiline />
    </View>,
  )

  await userEvent.type(screen.getByPlaceholderText('Title'), 'Hi{Enter}!{Backspace}{Backspace}o')
  expect(screen.getByPlaceholderText('Title')).toHaveDisplayValue('Ho')

  await userEvent.type(screen.getByPlaceholderText('Notes'), 'a{Enter}b')
  expect(screen.getByPlaceholderText('Notes')).toHaveDisplayValue('a\nb')
})

test('deletes a whole emoji with {Backspace}', async () => {
  await render(<TextInput placeholder="Status" />)
  await userEvent.type(screen.getByPlaceholderText('Status'), 'ok👍{Backspace}')
  expect(screen.getByPlaceholderText('Status')).toHaveDisplayValue('ok')
})

test('does nothing when touches are blocked', async () => {
  await render(
    <View isUserInteractionEnabled={false}>
      <TextInput placeholder="Name" />
    </View>,
  )

  await userEvent.type(screen.getByPlaceholderText('Name'), 'Ada')
  expect(screen.getByPlaceholderText('Name')).toHaveDisplayValue('')
})

test('throws for elements other than TextInput', async () => {
  await render(<Text>Not an input</Text>)
  await expect(userEvent.type(screen.getByText('Not an input'), 'x')).rejects.toThrow(
    'type() works only with TextInput elements, got: Text',
  )
})
