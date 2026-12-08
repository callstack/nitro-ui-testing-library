import type { RefreshControl, ViewDefinitionMap, ViewRef } from 'nitro-ui-renderer'
import { attachContainer, createContainer, detachContainer, type TestInstance } from 'test-renderer'

import { HOST_LIST_CELL } from './host-components'
import { withMockNativeFallback } from './native-view'
import { createScrollEvents } from './scroll-events'

type ListView = ViewDefinitionMap['ListView']['view']
type ApplySnapshot = ListView['applySnapshot']
type ItemDescriptor = Parameters<ApplySnapshot>[0][number]
type BindCell = Parameters<ApplySnapshot>[2]

export type ListRefreshEvents = {
  testOnly_emitRefresh(): void
}

type Cell = {
  id: number
  container: TestInstance
  version: number
  index: number
}

/** The containers fake lists created for their cells. */
const cellContainers = new WeakSet<object>()

/**
 * Whether `view` is the content view of a list cell, which is the cell's
 * container, so the test renderer can portal the cell's row into it.
 */
export function isCellContainer(view: object): view is TestInstance {
  return cellContainers.has(view)
}

/**
 * A stand-in for NitroUI's native `ListView`, the ref value of a `List`'s
 * host element. Like a list tall enough to show every row, it gives each item
 * a cell: a `ListCell` portal container (test-renderer's `createContainer`)
 * attached to the list in data order. `List` portals the item's row into the
 * cell, so rows follow their cells when items are inserted, moved or removed.
 * The tree is `ListView > ListCell > row`.
 *
 * A cell stays with its item while the item stays in the data, and is rebound
 * when the item's version or index changes, as on a device. Like iOS, it
 * applies snapshots in a microtask after the current JS turn, so the React
 * commit that attached the list has finished.
 */
export function createFakeListView(instance: TestInstance): object {
  const cells = new Map<string, Cell>()
  let order: string[] = []
  let nextCellId = 0
  let generation = 0

  const scrollEvents = createScrollEvents()
  const list = {
    ...scrollEvents,
    testOnly_emitRefresh() {
      // Test Renderer skips NitroUI's host prop setters. Read the latest committed
      // props to reflect refresh control changes and removals on the existing view.
      const { horizontal } = instance.props
      const refreshControl: RefreshControl | undefined = instance.props.refreshControl
      if (horizontal === true || refreshControl == null || refreshControl.refreshing) return
      // A pull only refreshes from the top. `pullToRefresh()` scrolls there first.
      if (scrollEvents.testOnly_getScrollOffset().y > 0) return
      const { onRefresh } = refreshControl
      onRefresh()
    },
    applySnapshot(items, _animated, bindCell, onApplied) {
      const snapshotGeneration = generation
      // Jest fakes queueMicrotask. Promise jobs still run under fake timers.
      void Promise.resolve().then(() => {
        // `clearDataSource()` drops snapshots that haven't applied yet.
        if (snapshotGeneration !== generation) return
        if (applyItems(items, bindCell, snapshotGeneration)) onApplied()
      })
    },
    clearDataSource() {
      generation += 1
      for (const cell of cells.values()) detachContainer(cell.container)
      cells.clear()
      order = []
    },
  } satisfies Pick<ListView, 'applySnapshot' | 'clearDataSource' | 'setOnScroll'> &
    ListRefreshEvents
  const view = withMockNativeFallback(list, 'View(ListView)')

  /**
   * Binds the snapshot's items. Returns `false` when the list was cleared
   * while binding: a bind runs `flushSync`, which also commits other pending
   * updates, such as one that unmounts this list, whose cleanup calls
   * `clearDataSource()`. Like a native list, it stops binding then: the cells
   * are gone, so the rest of the snapshot has nowhere to go.
   */
  function applyItems(items: ItemDescriptor[], bindCell: BindCell, snapshotGeneration: number) {
    const retained = new Set(items.map((item) => item.id))
    const retainedOrder = order.filter((id) => retained.has(id))
    for (const [id, cell] of cells) {
      if (retained.has(id)) continue
      detachContainer(cell.container)
      cells.delete(id)
    }

    let orderChanged = false
    let retainedIndex = 0
    for (const [index, item] of items.entries()) {
      let cell = cells.get(item.id)
      const isNew = cell === undefined
      if (cell === undefined) {
        const container = createContainer(HOST_LIST_CELL)
        cellContainers.add(container)
        cell = { id: nextCellId++, container, version: -1, index }
        cells.set(item.id, cell)
      }

      // Insertions leave the remaining retained cells in order. Once a retained
      // cell moves, later cells may also need moving to restore the order.
      if (!isNew) orderChanged ||= retainedOrder[retainedIndex++] !== item.id
      if (isNew || orderChanged) attachContainer(cell.container, view, index)
      if (isNew || cell.version !== item.version || cell.index !== index) {
        cell.version = item.version
        cell.index = index
        // `List` only passes the content view on to the renderer's `createPortal`.
        bindCell(cell.id, cell.container as unknown as ViewRef, item.id, index)
        if (generation !== snapshotGeneration) return false
      }
    }

    order = items.map((item) => item.id)
    return true
  }

  return view
}
