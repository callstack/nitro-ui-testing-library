// Checks that the same test file runs unchanged on Jest, Vitest and Bun.
// Replace with real tests once the library is ported.
test('runs with shared runner globals', () => {
  const fn = jest.fn((value: number) => value * 2)

  expect(fn(21)).toBe(42)
  expect(fn).toHaveBeenCalledWith(21)
})
