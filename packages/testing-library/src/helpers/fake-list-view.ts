import type { ViewDefinitionMap, ViewRef } from 'nitro-ui-renderer'
import type { TestContainer } from 'test-renderer'

import { HOST_LIST_CELL } from './host-components'
import { withMockNativeFallback } from './native-view'

type ListView = ViewDefinitionMap['ListView']['view']
type ApplySnapshot = ListView['applySnapshot']
type ItemDescriptor = Parameters<ApplySnapshot>[0][number]
type BindCell = Parameters<ApplySnapshot>[2]

/** Creates native containers in the root that renders the list. */
export type CreateContainer = (type: string) => TestContainer

type Cell = {
  id: number
  container: TestContainer
  version: number
  index: number
}

/** The containers fake lists created for their cells. */
const cellContainers = new WeakSet<object>()

/**
 * Whether `view` is the content view of a list cell, which is the cell's
 * container, so the test renderer can portal the cell's row into it.
 */
export function isCellContainer(view: object): view is TestContainer {
  return cellContainers.has(view)
}

/**
 * A stand-in for NitroUI's native `ListView`, the ref value of a `List`'s
 * host element. Like a list tall enough to show every row, it gives each item
 * a cell: a native container attached to the list in data order. `List`
 * portals the item's row into the cell's container, so rows follow their
 * cells when items are inserted, moved or removed. Containers are
 * transparent, so the test renderer wraps each row in a `ListCell` element
 * (`helpers/test-renderer-context.ts`).
 *
 * A cell stays with its item while the item stays in the data, and is rebound
 * when the item's version or index changes, as on a device. Like iOS, it
 * applies snapshots in a microtask after the current JS turn, so the React
 * commit that attached the list has finished.
 */
export function createFakeListView(createContainer: CreateContainer): object {
  const cells = new Map<string, Cell>()
  let nextCellId = 0
  let generation = 0

  const list: Pick<ListView, 'applySnapshot' | 'clearDataSource'> = {
    applySnapshot(items, _animated, bindCell, onApplied) {
      const snapshotGeneration = generation
      queueMicrotask(() => {
        // `clearDataSource()` drops snapshots that haven't applied yet.
        if (snapshotGeneration !== generation) return
        applyItems(items, bindCell)
        onApplied()
      })
    },
    clearDataSource() {
      generation += 1
      for (const cell of cells.values()) cell.container.detach()
      cells.clear()
    },
  }
  const view = withMockNativeFallback(list, 'View(ListView)')

  function applyItems(items: ItemDescriptor[], bindCell: BindCell) {
    const retained = new Set(items.map((item) => item.id))
    for (const [id, cell] of cells) {
      if (retained.has(id)) continue
      cell.container.detach()
      cells.delete(id)
    }

    items.forEach((item, index) => {
      let cell = cells.get(item.id)
      const isNew = cell === undefined
      if (cell === undefined) {
        const container = createContainer(HOST_LIST_CELL)
        cellContainers.add(container)
        cell = { id: nextCellId++, container, version: -1, index }
        cells.set(item.id, cell)
      }
      // Cells before this one are already in place, so this puts it at `index`.
      cell.container.attach(view, index)
      if (isNew || cell.version !== item.version || cell.index !== index) {
        cell.version = item.version
        cell.index = index
        // `List` only passes the content view on to the renderer's `createPortal`.
        bindCell(cell.id, cell.container as unknown as ViewRef, item.id, index)
      }
    })
  }

  return view
}
