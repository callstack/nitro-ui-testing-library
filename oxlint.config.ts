import nitroUi from '@callstack/oxlint-preset/nitro-ui'
import { defineConfig } from 'oxlint'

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
  'packages/testing-library/src/act.ts',
  'packages/testing-library/src/device.ts',
  'packages/testing-library/src/helpers/device-state.ts',
  'packages/testing-library/src/helpers/fake-device-hybrids.ts',
  'packages/testing-library/src/helpers/fake-list-view.ts',
  'packages/testing-library/src/helpers/fake-view-controller.ts',
  'packages/testing-library/src/helpers/format.ts',
  'packages/testing-library/src/helpers/gestures.ts',
  'packages/testing-library/src/helpers/mock-text-input-ref.ts',
  'packages/testing-library/src/helpers/native-stub.ts',
  'packages/testing-library/src/helpers/native-view.ts',
  'packages/testing-library/src/helpers/ref-values.ts',
  'packages/testing-library/src/helpers/timers.ts',
  'packages/testing-library/src/helpers/validate-element.ts',
  'packages/testing-library/src/index.ts',
  'packages/testing-library/src/matchers/bun-types.ts',
  'packages/testing-library/src/matchers/index.ts',
  'packages/testing-library/src/matchers/subset.ts',
  'packages/testing-library/src/matchers/to-be-in-the-view-tree.ts',
  'packages/testing-library/src/matchers/types.ts',
  'packages/testing-library/src/matchers/utils.ts',
  'packages/testing-library/src/matchers/vitest-types.ts',
  'packages/testing-library/src/matches.ts',
  'packages/testing-library/src/queries/display-value.ts',
  'packages/testing-library/src/queries/make-queries.ts',
  'packages/testing-library/src/queries/placeholder-text.ts',
  'packages/testing-library/src/queries/text.ts',
  'packages/testing-library/src/render.tsx',
  'packages/testing-library/src/setup/bun.ts',
  'packages/testing-library/src/setup/jest.ts',
  'packages/testing-library/src/setup/native-globals.ts',
  'packages/testing-library/src/setup/vitest.ts',
  'packages/testing-library/src/user-event/hit-test.ts',
  'packages/testing-library/src/user-event/scroll-to.ts',
  'packages/testing-library/src/user-event/tap.ts',
  'packages/testing-library/src/user-event/touch-arbiter.ts',
  'packages/testing-library/src/user-event/type.ts',
  'packages/testing-library/src/wait-for.ts',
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
    'quality/no-unsafe-dictionary-type': 'off',
    ...spacing.rules,
  },
})
