import type { ScrollEvent, ViewDefinitionMap } from 'nitro-ui-renderer'

export type ScrollEvents = Pick<ViewDefinitionMap['ScrollView']['view'], 'setOnScroll'> & {
  testOnly_getScrollOffset(): ScrollEvent['contentOffset']
  testOnly_emitScroll(event: ScrollEvent): void
}

export function createScrollEvents(): ScrollEvents {
  let onScroll: Parameters<ScrollEvents['setOnScroll']>[0]
  let offset = { x: 0, y: 0 }
  return {
    setOnScroll(callback) {
      onScroll = callback
    },
    testOnly_getScrollOffset() {
      return offset
    },
    testOnly_emitScroll(event) {
      offset = { ...event.contentOffset }
      onScroll?.(event)
    },
  }
}
