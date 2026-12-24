/** Any member, call or `new` of a stub gives another stub. */
export type NativeStub = {
  (...args: unknown[]): NativeStub
  new (...args: unknown[]): NativeStub
  [member: string]: NativeStub
}

/**
 * A stand-in for any native hybrid class, instance, method or value. Every
 * property read returns another stub, and calling or constructing one returns
 * a stub too. Tests render to test-renderer, so output never depends on native
 * calls; stubs only let code that makes them run.
 */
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
