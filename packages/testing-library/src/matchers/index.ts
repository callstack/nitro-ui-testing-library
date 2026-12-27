import { toBeInTheViewTree } from './to-be-in-the-view-tree'
import { toBeEmptyElement } from './to-be-empty-element'
import { toContainElement } from './to-contain-element'
import { toHaveTextContent } from './to-have-text-content'
import { toHaveDisplayValue } from './to-have-display-value'
import { toHaveProp } from './to-have-prop'
import { toHaveStyle } from './to-have-style'
import { toHaveLayout } from './to-have-layout'

// Ref: https://github.com/callstack/react-native-testing-library/blob/07df7ea96154a04051becb56039db696b31d20b0/src/matchers/index.ts
// Adapted from React Native Testing Library. Its other matchers need accessibility props, which
// NitroUI does not have.
export const matchers = {
  toBeInTheViewTree,
  toBeEmptyElement,
  toContainElement,
  toHaveTextContent,
  toHaveDisplayValue,
  toHaveProp,
  toHaveStyle,
  toHaveLayout,
}
