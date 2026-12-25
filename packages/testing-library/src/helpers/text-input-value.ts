import type { TestInstance } from 'test-renderer'

/**
 * The text a host `TextInput` shows now. Its ref value holds the text: the
 * mock native input in the simulation, or the native view on a device.
 */
export function getTextInputValue(host: TestInstance): string {
  const input = host.refValue as { text?: string } | null
  return input?.text ?? host.props.initialText ?? ''
}
