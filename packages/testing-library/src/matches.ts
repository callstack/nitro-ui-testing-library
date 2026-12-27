export type NormalizerFn = (text: string) => string

export type TextMatch = string | RegExp

export type TextMatchOptions = {
  /**
   * Match the whole string, case-sensitively. Defaults to `true`. Regular expressions ignore it.
   */
  exact?: boolean
  /** Normalizes text before matching. Defaults to trimming and collapsing whitespace. */
  normalizer?: NormalizerFn
}

type NormalizerConfig = {
  trim?: boolean
  collapseWhitespace?: boolean
}

export function getDefaultNormalizer({
  trim = true,
  collapseWhitespace = true,
}: NormalizerConfig = {}): NormalizerFn {
  return (text) => {
    let result = text
    if (trim) result = result.trim()
    if (collapseWhitespace) result = result.replaceAll(/\s+/g, ' ')
    return result
  }
}

// Ref: https://github.com/callstack/react-native-testing-library/blob/07df7ea96154a04051becb56039db696b31d20b0/src/matches.ts
// Adapted from React Native Testing Library.
export function matches(
  matcher: TextMatch,
  text: unknown,
  { exact = true, normalizer = getDefaultNormalizer() }: TextMatchOptions = {},
): boolean {
  if (typeof text !== 'string') return false

  const normalizedText = normalizer(text)
  if (typeof matcher === 'string') {
    const normalizedMatcher = normalizer(matcher)
    return exact
      ? normalizedText === normalizedMatcher
      : normalizedText.toLowerCase().includes(normalizedMatcher.toLowerCase())
  }

  // External fact: a global or sticky regex starts at the `lastIndex` of its previous match, so it
  // can miss a match in the next text.
  matcher.lastIndex = 0
  return matcher.test(normalizedText)
}
