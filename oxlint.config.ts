import nitroUi from '@callstack/oxlint-preset/nitro-ui'
import { defineConfig } from 'oxlint'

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

const FILES_WITH_OLD_COMMENTS = [
  'examples/basic/babel.config.cjs',
  'examples/basic/jest.config.cjs',
  'examples/basic/src/App.tsx',
  'examples/basic/src/components/Button.tsx',
  'examples/basic/src/components/SignInForm.tsx',
  'examples/basic/test/vitest-jest-compat.ts',
  'examples/basic/vitest.config.ts',
  'packages/testing-library/babel.config.cjs',
  'packages/testing-library/jest.config.cjs',
  'packages/testing-library/src/__tests__/device.test.tsx',
  'packages/testing-library/src/__tests__/matchers.test.tsx',
  'packages/testing-library/src/__tests__/refs.test.tsx',
  'packages/testing-library/src/__tests__/render.test.tsx',
  'packages/testing-library/src/__tests__/setup.test.tsx',
  'packages/testing-library/src/__tests__/user-event-gesture-relations.test.tsx',
  'packages/testing-library/src/__tests__/user-event-gestures.test.tsx',
  'packages/testing-library/src/__tests__/user-event-type.test.tsx',
  'packages/testing-library/src/__tests__/validate-element.test.tsx',
  'packages/testing-library/src/__tests__/wait-for.test.tsx',
  'packages/testing-library/test/vitest-jest-compat.ts',
  'packages/testing-library/tsdown.config.ts',
  'packages/testing-library/vitest.config.ts',
  'scripts/check-deps.ts',
  'scripts/release-packages.js',
]

/** Blank lines after multiline blocks. The website's config uses it too. */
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
    { files: FILES_WITH_OLD_COMMENTS, rules: { 'no-excuses/no-comments': 'off' } },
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
    'no-excuses/no-comments': ['error', { jsdoc: 'all' }],
    'quality/no-unsafe-dictionary-type': 'off',
    ...spacing.rules,
  },
})
