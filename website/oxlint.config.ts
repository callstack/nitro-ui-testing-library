import react from '@callstack/oxlint-preset/react'
import { defineConfig } from 'oxlint'

import { spacing } from '../oxlint.config.ts'

export default defineConfig({
  extends: [react],
  env: react.env,
  jsPlugins: spacing.jsPlugins,
  overrides: [
    { files: ['theme/PackageManagerTabs.tsx'], rules: { 'no-excuses/no-comments': 'off' } },
  ],
  rules: {
    'no-excuses/no-comments': ['error', { jsdoc: 'all' }],
    ...spacing.rules,
  },
})
