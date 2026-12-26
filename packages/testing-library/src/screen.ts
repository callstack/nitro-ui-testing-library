import type { TestInstance } from 'test-renderer'

import type { RenderResult } from './render'

const NOT_RENDERED = '`render` function has not been called'

let current: RenderResult | null = null
let isCurrentUnmounted = () => false

export function setRenderResult(result: RenderResult, isUnmounted: () => boolean) {
  current = result
  isCurrentUnmounted = isUnmounted
}

/** The result of the latest `render()` call, or `null` before the first one. */
export function getRenderResult(): RenderResult | null {
  return current
}

/** The latest render's container, or `null` when it's unmounted or nothing was rendered. */
export function getMountedContainer(): TestInstance | null {
  if (current == null || isCurrentUnmounted()) return null
  return current.container
}

export function clearRenderResult() {
  current = null
}

/** The result of the latest `render()` call. */
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the target stays empty, the handler reads the latest result
export const screen = new Proxy({} as RenderResult, {
  get(_target, prop) {
    if (current == null) throw new Error(`${NOT_RENDERED}, cannot access screen.${String(prop)}`)
    // oxlint-disable-next-line typescript/no-unsafe-return, quality/no-reflect-get -- a proxy forwards any member unchanged
    return Reflect.get(current, prop)
  },
})
