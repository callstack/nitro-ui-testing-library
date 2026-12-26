import react from '@callstack/oxlint-preset/react'
import { defineConfig } from 'oxlint'

import { spacing } from '../oxlint.config.ts'

export default defineConfig({
  extends: [react],
  env: react.env,
  jsPlugins: spacing.jsPlugins,
  rules: {
    'no-excuses/no-comments': ['error', { jsdoc: 'none' }],
    ...spacing.rules,
  },
})
