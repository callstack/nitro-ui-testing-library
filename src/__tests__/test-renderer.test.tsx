// Checks the vendored test-renderer build (see vendor/README.md) on every
// runner. Replace with real tests once `render` is ported.
import { act, createElement, createRef } from 'react'
import { createRoot } from 'test-renderer'

const globals = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
globals.IS_REACT_ACT_ENVIRONMENT = true

test('gives host refs the value from createRefValue', async () => {
  const createRefValue = jest.fn((instance: { type: string }) => ({
    native: instance.type,
  }))
  const root = createRoot({ createRefValue })
  const ref = createRef<object>()

  await act(async () => {
    root.render(createElement('View', { ref, testID: 'box' }))
  })

  const view = root.container.queryAll((node) => node.type === 'View')[0]
  expect(ref.current).toEqual({ native: 'View' })
  expect(view?.refValue).toBe(ref.current)
  expect(createRefValue).toHaveBeenCalledTimes(1)

  await act(async () => {
    root.unmount()
  })
})
