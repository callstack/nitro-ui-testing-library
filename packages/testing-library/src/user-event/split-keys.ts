const SPECIAL_KEYS = /(\{Backspace\}|\{Enter\})/

/** Splits text into keys: characters (whole emoji included) and special keys. */
export function splitKeys(text: string): string[] {
  return text
    .split(SPECIAL_KEYS)
    .flatMap((part) => (SPECIAL_KEYS.test(part) ? [part] : Array.from(part)))
}
