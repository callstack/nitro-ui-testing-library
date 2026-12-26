import { vi } from 'vitest'

/** Lets the same test files use `jest.fn()` and `jest.spyOn()` on Vitest too. */
Object.assign(globalThis, { jest: vi })
