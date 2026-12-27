import type { TestInstance } from 'test-renderer'

import { HOST_TEXT } from './host-components'

export function getTextContent(node: TestInstance | string | null): string {
  if (node == null) return ''
  if (typeof node === 'string') return node

  if (
    node.type === HOST_TEXT &&
    node.children.length === 0 &&
    typeof node.props.text === 'string'
  ) {
    return node.props.text
  }

  return node.children.map(getTextContent).join('')
}
