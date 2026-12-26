import nitroUi from '@callstack/oxlint-preset/nitro-ui'
import { defineConfig } from 'oxlint'

const PACKAGE_ENTRYPOINTS = ['packages/*/src/index.ts', 'packages/*/src/setup/{jest,vitest,bun}.ts']

const FILES_LOADED_BEFORE_NITRO_UI = [
  'packages/testing-library/src/setup/native-globals.ts',
  'packages/testing-library/src/helpers/device-state.ts',
  'packages/testing-library/src/helpers/fake-device-hybrids.ts',
  'packages/testing-library/src/helpers/gestures.ts',
  'packages/testing-library/src/helpers/host-components.ts',
  'packages/testing-library/src/helpers/mock-text-input-ref.ts',
  'packages/testing-library/src/helpers/native-stub.ts',
  'packages/testing-library/src/helpers/native-view.ts',
  'packages/testing-library/src/helpers/scroll-events.ts',
]

export const spacing = defineConfig({
  jsPlugins: ['@stylistic/eslint-plugin'],
  rules: {
    '@stylistic/padding-line-between-statements': [
      'error',
      {
        blankLine: 'always',
        prev: {
          selector:
            ":matches(BlockStatement, SwitchStatement, TryStatement, [body.type='BlockStatement'], IfStatement:has(> BlockStatement))",
          lineMode: 'multiline',
        },
        next: '*',
      },
    ],
  },
})

export default defineConfig({
  extends: [nitroUi],
  env: nitroUi.env,
  ignorePatterns: ['refs/**'],
  jsPlugins: spacing.jsPlugins,
  overrides: [
    {
      files: FILES_LOADED_BEFORE_NITRO_UI,
      rules: {
        'typescript/no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: ['nitro-ui-renderer', 'nitro-core'],
                allowTypeImports: true,
                message: 'This file loads before NitroUI, so it can import only its types.',
              },
            ],
          },
        ],
      },
    },
    { files: ['scripts/**', 'examples/basic/src/App.tsx'], rules: { 'no-console': 'off' } },
    {
      files: ['scripts/*.js'],
      rules: {
        'typescript/restrict-plus-operands': 'off',
        'typescript/restrict-template-expressions': 'off',
      },
    },
    {
      files: ['packages/testing-library/src/matchers/*types.ts'],
      rules: {
        'typescript/no-empty-object-type': ['error', { allowInterfaces: 'with-single-extends' }],
      },
    },
  ],
  rules: {
    'no-excuses/no-comments': ['error', { jsdoc: 'public', entries: PACKAGE_ENTRYPOINTS }],
    'quality/no-unsafe-dictionary-type': 'off',
    ...spacing.rules,
  },
})
