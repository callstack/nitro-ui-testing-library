import { Text, TextInput, View } from 'nitro-ui-renderer'
import { createRef, Fragment } from 'react'

import { render, within } from '../../index'
import { setRenderResult } from '../../screen'
import { MountedTree, MountedTreeRoot } from '../mounted-tree'

async function renderTree(element: React.ReactElement) {
  const ref = createRef<MountedTreeRoot>()
  const tree = new MountedTree(ref)
  const wrap = (child: React.ReactElement) => <MountedTreeRoot ref={ref}>{child}</MountedTreeRoot>
  const view = await render(wrap(element))
  setRenderResult({ ...view, container: tree.container })
  return {
    container: tree.container,
    view,
    rerender: (next: React.ReactElement) => view.rerender(wrap(next)),
  }
}

test('reads the same tree as the simulation', async () => {
  const { container, view } = await renderTree(
    <Fragment>
      <View layout={{ padding: 4 }}>
        <Text color="red">Count: {'1'}</Text>
        {null}
      </View>
      <TextInput placeholder="Name" />
    </Fragment>,
  )

  expect(container.children).toHaveLength(2)
  expect(container.toJSON()!.children).toEqual(view.container.toJSON()!.children)
})

test('works with queries and matchers', async () => {
  const { container } = await renderTree(
    <View>
      <Text>Hello</Text>
    </View>,
  )

  const text = within(container).getByText('Hello')

  expect(text).toBeInTheViewTree()
  expect(text.parent).toHaveTextContent('Hello')
  expect(within(container).queryByText('Bye')).toBeNull()
})

test('follows updates and keeps instances', async () => {
  const { container, rerender } = await renderTree(<Text>One</Text>)
  const text = within(container).getByText('One')

  await rerender(<Text>Two</Text>)
  expect(within(container).getByText('Two')).toBe(text)

  await rerender(<View />)
  expect(text).not.toBeInTheViewTree()
})
