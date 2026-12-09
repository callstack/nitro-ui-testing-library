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

const cellContainers = new WeakSet<object>()

export function isCellContainer(view: object): view is TestInstance {
  return cellContainers.has(view)
}

export function createFakeListView(
  listInstance: TestInstance,
  attachCell = attachContainer,
): object {
  const cells = new Map<string, Cell>()
  let itemOrder: string[] = []
  let nextCellId = 0
  let dataSourceGeneration = 0

  const scrollEvents = createScrollEvents()
  const list = {
    ...scrollEvents,
    testOnly_emitRefresh() {
      const onRefresh = getRefreshHandler()
      onRefresh?.()
    },
    applySnapshot(items, _animated, bindCell, onApplied) {
      const snapshotGeneration = dataSourceGeneration
      queueMicrotaskEvenUnderFakeTimers(() => {
        if (wasClearedSince(snapshotGeneration)) return
        bindSnapshotItems(items, bindCell, snapshotGeneration)
        if (!wasClearedSince(snapshotGeneration)) onApplied()
      })
    },
    clearDataSource() {
      dataSourceGeneration += 1
      for (const cell of cells.values()) detachContainer(cell.container)
      cells.clear()
      itemOrder = []
    },
  } satisfies Pick<ListView, 'applySnapshot' | 'clearDataSource' | 'setOnScroll'> &
    ListRefreshEvents
  const view = withMockNativeFallback(list, 'View(ListView)')

  function getRefreshHandler(): (() => void) | undefined {
    const { horizontal } = listInstance.props
    const refreshControl: RefreshControl | undefined = listInstance.props.refreshControl
    const isScrolledDown = scrollEvents.testOnly_getScrollOffset().y > 0
    if (horizontal === true || refreshControl == null || refreshControl.refreshing) return
    if (isScrolledDown) return
    const { onRefresh } = refreshControl
    return onRefresh
  }

  function wasClearedSince(snapshotGeneration: number): boolean {
    return dataSourceGeneration !== snapshotGeneration
  }

  function bindSnapshotItems(
    items: ItemDescriptor[],
    bindCell: BindCell,
    snapshotGeneration: number,
  ) {
    const nextOrder = items.map((item) => item.id)
    const pendingIds = new Set(nextOrder)
    for (const [id, cell] of cells) {
      if (pendingIds.has(id)) continue
      detachContainer(cell.container)
      cells.delete(id)
    }

    const previousOrder = itemOrder.values()
    let nextPreviousId = previousOrder.next().value
    for (const [index, item] of items.entries()) {
      // Cells after the placed prefix still have their previous relative order.
      while (nextPreviousId !== undefined && !pendingIds.has(nextPreviousId)) {
        nextPreviousId = previousOrder.next().value
      }

      let cell = cells.get(item.id)
      const isNew = cell === undefined
      if (cell === undefined) {
        const container = createContainer(HOST_LIST_CELL)
        cellContainers.add(container)
        cell = { id: nextCellId++, container, version: -1, index }
        cells.set(item.id, cell)
      }

      if (item.id !== nextPreviousId) attachCell(cell.container, view, index)
      pendingIds.delete(item.id)
      if (isNew || cell.version !== item.version || cell.index !== index) {
        cell.version = item.version
        cell.index = index
        const cellContentView = cell.container as unknown as ViewRef
        bindCell(cell.id, cellContentView, item.id, index)
        if (wasClearedSince(snapshotGeneration)) return
      }
    }

    itemOrder = nextOrder
  }

  return view
}

function queueMicrotaskEvenUnderFakeTimers(callback: () => void): void {
  void Promise.resolve().then(callback)
}
