export type NativeStub = {
  (...args: unknown[]): NativeStub
  new (...args: unknown[]): NativeStub
  [member: string]: NativeStub
}

export function createNativeStub(name: string): NativeStub {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion, quality/no-chained-type-assertions -- the proxy handler below implements the type, not its target
  return new Proxy(target as unknown as NativeStub, {
    get(_target, prop) {
      if (prop === 'toString' || prop === Symbol.toPrimitive) return () => `[NativeStub ${name}]`
      const isPromiseOrIterableCheck = prop === 'then' || typeof prop === 'symbol'
      if (isPromiseOrIterableCheck) return undefined
      return createNativeStub(`${name}.${prop}`)
    },
    apply: () => createNativeStub(`${name}()`),
    construct: () => createNativeStub(`new ${name}`),
  })

  function target() {}
}
