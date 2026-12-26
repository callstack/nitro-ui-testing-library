type Callsite = Parameters<typeof Error.captureStackTrace>[1]

export class ErrorWithStack extends Error {
  constructor(message: string, callsite: Callsite) {
    super(message)
    Error.captureStackTrace?.(this, callsite)
  }
}

export function copyStackTrace(target: Error, source: Error) {
  if (source.stack) target.stack = source.stack.replace(source.message, target.message)
}

// External fact: Jest prints the stack, which starts with the message, so it doesn't show a change
// to `message` alone.
export function replaceMessageAndStackHeader(error: Error, message: string) {
  error.stack = error.stack?.replace(error.message, message)
  error.message = message
}
