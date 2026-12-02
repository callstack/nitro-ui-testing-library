// Internal to this repo's test suite: finds host elements by type until the
// queries are ported.
import type { TestInstance } from 'test-renderer'

export function findAllHosts(container: TestInstance, type: string): TestInstance[] {
  return container.queryAll((node) => node.type === type)
}

export function findHost(container: TestInstance, type: string): TestInstance {
  const [host] = findAllHosts(container, type)
  if (host == null) throw new Error(`No host element of type ${type}`)
  return host
}
