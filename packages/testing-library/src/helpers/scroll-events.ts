import type { ScrollEvent, ViewDefinitionMap } from 'nitro-ui-renderer'

export type ScrollEvents = Pick<ViewDefinitionMap['ScrollView']['view'], 'setOnScroll'> & {
  getScrollOffset(): ScrollEvent['contentOffset']
  emitScroll(event: ScrollEvent): void
}

/** Holds this view's scroll position and the native callback registered by NitroUI. */
export function createScrollEvents(): ScrollEvents {
  let onScroll: Parameters<ScrollEvents['setOnScroll']>[0]
  let offset = { x: 0, y: 0 }
  return {
    setOnScroll(callback) {
      onScroll = callback
    },
    getScrollOffset() {
      return offset
    },
    emitScroll(event) {
      offset = { ...event.contentOffset }
      onScroll?.(event)
    },
  }
}
