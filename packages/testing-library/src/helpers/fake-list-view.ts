import type { ViewDefinitionMap, ViewRef } from 'nitro-ui-renderer'

import { createMockViewRef, withMockNativeFallback } from './native-view'

type ListView = ViewDefinitionMap['ListView']['view']
type ApplySnapshot = ListView['applySnapshot']
type ItemDescriptor = Parameters<ApplySnapshot>[0][number]
type BindCell = Parameters<ApplySnapshot>[2]

type Cell = {
  id: number
  content: ViewRef
  version: number
  index: number
}

/** The list that owns each cell's content view, so its rows portal into it. */
const cellLists = new WeakMap<object, object>()

/**
 * Returns the list that owns `view` when it's the content view of a list
 * cell, so the test renderer can portal the cell's row into the list.
 */
export function getCellList(view: object): object | undefined {
  return cellLists.get(view)
}

/**
 * A stand-in for NitroUI's native `ListView`, the ref value of a `List`'s
 * host element. Like a list tall enough to show every row, it binds a cell to
 * each item, so every row renders and queries find it. A cell stays with its
 * item while the item stays in the data, and is rebound when the item's
 * version or index changes, as on a device.
 *
 * Like iOS, it applies snapshots in a microtask after the current JS turn, so
 * the React commit that attached the list has finished.
 */
export function createFakeListView(): object {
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
      cells.clear()
    },
  }
  const view = withMockNativeFallback(list, 'View(ListView)')

  function applyItems(items: ItemDescriptor[], bindCell: BindCell) {
    const retained = new Set(items.map((item) => item.id))
    for (const id of cells.keys()) {
      if (!retained.has(id)) cells.delete(id)
    }
    items.forEach((item, index) => {
      const cell = cells.get(item.id)
      if (cell === undefined) {
        const content = createMockViewRef('ListCell') as ViewRef
        cellLists.set(content, view)
        const id = nextCellId++
        cells.set(item.id, { id, content, version: item.version, index })
        bindCell(id, content, item.id, index)
      } else if (cell.version !== item.version || cell.index !== index) {
        cell.version = item.version
        cell.index = index
        bindCell(cell.id, cell.content, item.id, index)
      }
    })
  }

  return view
}
