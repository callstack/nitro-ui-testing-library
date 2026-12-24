import type { TestInstance } from 'test-renderer'

/** A detached subtree has a host node or portal container as its root. */
export function isMounted(element: TestInstance): boolean {
  let root = element
  while (root.parent) root = root.parent
  return root.type === ''
}

/** What a user event got instead of the element it needs, for error messages. */
export function describeElement(element: unknown): string {
  const isElement = typeof element === 'object' && element !== null && 'type' in element
  return isElement && typeof element.type === 'string' ? element.type : String(element)
}
