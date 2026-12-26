import type { TestInstance } from 'test-renderer'

export function isMounted(element: TestInstance): boolean {
  let root = element
  while (root.parent) root = root.parent
  const isRootContainer = root.type === ''
  return isRootContainer
}

export function describeElement(element: unknown): string {
  const isElement = typeof element === 'object' && element !== null && 'type' in element
  return isElement && typeof element.type === 'string' ? element.type : String(element)
}
