/**
 * A stand-in for any native hybrid class, instance, method or value. Every
 * property read returns another stub, and calling or constructing one returns
 * a stub too. Tests render to test-renderer, so output never depends on native
 * calls; stubs only let code that makes them run.
 */
export function createNativeStub(name: string): any {
  return new Proxy(function () {}, {
    get(_target, prop) {
      if (prop === 'toString' || prop === Symbol.toPrimitive) return () => `[NativeStub ${name}]`
      // Keep stubs from looking like promises or iterables.
      if (prop === 'then' || typeof prop === 'symbol') return undefined
      return createNativeStub(`${name}.${String(prop)}`)
    },
    apply: () => createNativeStub(`${name}()`),
    construct: () => createNativeStub(`new ${name}`),
  })
}
