import { vi } from 'vitest'

/**
 * Lets the same test files use `jest.fn()` and `jest.useFakeTimers()` on every
 * runner. Vitest calls its mock API `vi`.
 */
Object.assign(globalThis, { jest: vi })
