type Callsite = Parameters<typeof Error.captureStackTrace>[1]

/**
 * An error whose stack trace starts at the caller of `callsite`, so failures
 * point at the test rather than at library internals.
 */
export class ErrorWithStack extends Error {
  constructor(message: string, callsite: Callsite) {
    super(message)
    Error.captureStackTrace?.(this, callsite)
  }
}

/** Gives `target` the stack of `source`, so async failures point at the caller. */
export function copyStackTrace(target: Error, source: Error) {
  if (source.stack) target.stack = source.stack.replace(source.message, target.message)
}

/** Changes the message in the stack too, since Jest prints the stack, which starts with it. */
export function replaceMessageAndStackHeader(error: Error, message: string) {
  error.stack = error.stack?.replace(error.message, message)
  error.message = message
}
