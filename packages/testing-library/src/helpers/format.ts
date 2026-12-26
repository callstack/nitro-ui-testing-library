import type * as PrettyFormat from 'pretty-format'
import type { JsonElement } from 'test-renderer'

// oxlint-disable-next-line typescript/no-require-imports, typescript/no-unsafe-type-assertion -- Bun needs the CommonJS build, and `require` returns `any`
const { format, plugins } = require('pretty-format') as typeof PrettyFormat

export const reactPlugins = [plugins.ReactTestComponent, plugins.ReactElement]

export function formatJson(json: JsonElement): string {
  return format(json, { plugins: reactPlugins, highlight: false })
}
