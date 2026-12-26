import type { RenderResult } from './render'

type Screen = RenderResult & {
  /** Set after `unmount()`, when reading `container` throws. */
  readonly isDetached: boolean
}

const NOT_RENDERED = '`render` function has not been called'

let current: Screen | null = null

export function setRenderResult(result: Screen) {
  current = result
}

/** The result of the latest `render()` call, or `null` before the first one. */
export function getRenderResult(): Screen | null {
  return current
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
