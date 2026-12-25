/** React's async `act()` needs a `MessageChannel`, which Hermes doesn't have. */
export function installMessageChannel() {
  const globals = globalThis as { MessageChannel?: unknown }
  globals.MessageChannel ??= TimerMessageChannel
}

class TimerMessageChannel {
  readonly port1: { onmessage: (() => void) | null } = { onmessage: null }
  readonly port2 = { postMessage: () => void setTimeout(() => this.port1.onmessage?.(), 0) }
}
