import type { TestInstance } from 'test-renderer'

/** A detached subtree has a host node or portal container as its root. */
export function isMounted(element: TestInstance): boolean {
  let root = element
  while (root.parent) root = root.parent
  return root.type === ''
}
