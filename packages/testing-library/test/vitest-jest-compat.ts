// Internal to this repo's test suite, not part of the library: lets the same
// test files use `jest.fn()` and `jest.spyOn()` on Vitest too. Jest and Bun
// provide the `jest` global themselves.
import { vi } from 'vitest'

Object.assign(globalThis, { jest: vi })
