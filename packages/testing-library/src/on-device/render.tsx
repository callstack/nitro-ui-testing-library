import { render as mount } from 'nitro-ui-harness'
import { createRef, type ReactElement } from 'react'

import type { render as simulatedRender, RenderResult } from '../render'
import { setRenderResult } from '../screen'
import { within } from '../within'
import { settle } from './act'
import { applyDeviceOptions } from './device'
import { MountedTree, MountedTreeRoot } from './mounted-tree'

/** Renders a NitroUI element as real native views, in the app's window. */
export const render: typeof simulatedRender = async (
  element,
  { wrapper: Wrapper, device } = {},
) => {
  if (device) await applyDeviceOptions(device)
  const treeRoot = createRef<MountedTreeRoot>()
  const tree = new MountedTree(treeRoot)
  const wrap = (child: ReactElement) => (
    <MountedTreeRoot ref={treeRoot}>{Wrapper ? <Wrapper>{child}</Wrapper> : child}</MountedTreeRoot>
  )

  const view = await mount(wrap(element))
  await settle()

  const container = tree.container
  const result: RenderResult = {
    ...within(container),
    rerender: async (next) => {
      await view.rerender(wrap(next))
      await settle()
    },
    unmount: () => view.unmount(),
    toJSON: () => {
      const json = container.toJSON()
      if (json == null || json.children.length === 0) return null
      const [first] = json.children
      return json.children.length === 1 && typeof first !== 'string' ? first! : json
    },
    container,
    get root() {
      const [first] = container.children
      return first === undefined || typeof first === 'string' ? null : first
    },
  }

  setRenderResult(result)
  return result
}
