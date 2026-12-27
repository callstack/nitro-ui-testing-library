import type { TestInstance } from 'test-renderer'

export function isMounted(element: TestInstance): boolean {
  let root = element
  while (root.parent) root = root.parent
  // External fact: in test-renderer, only the root container has an empty `type`. A detached subtree
  // has a host element or a portal container as its root.
  return root.type === ''
}

export function describeElement(element: unknown): string {
  const isElement = typeof element === 'object' && element !== null && 'type' in element
  return isElement && typeof element.type === 'string' ? element.type : String(element)
}
