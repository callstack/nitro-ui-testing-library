# Basic example

A NitroUI app created from the default template, with a few small components
tested by `nitro-ui-testing-library` on Jest, Vitest and `bun test`. It shows
how an app sets up each runner, and CI runs it against the pinned and the
latest NitroUI.

`src/components/MessageList.tsx` and its test show how to render a `List`
and update its rows through a data source.
The `ThemedCard` and `Counter` tests show inline snapshots of
`screen.toJSON()` and of one element, which print the same on all three
runners.

It uses the built library, so run `bun run build` at the repo root first
(`bun run test:examples` there does both).

```bash
bun run typecheck
bun run test        # Jest, then Vitest, then bun test
```

## Runner setup

- NitroUI packages ship TypeScript sources, so every runner has to compile
  them: `transformIgnorePatterns` on Jest, `server.deps.inline` on Vitest. Bun
  does it natively.
- Only Jest uses Babel. `babel.config.cjs` adds the decorators syntax, which
  NitroUI's hybrid specs use, and `jest.config.cjs` picks this project's
  `babel-jest` (Babel 8) over Jest's bundled one.
- `test/vitest-jest-compat.ts` lets the same tests use `jest.fn()` and
  `jest.useFakeTimers()` on Vitest, which calls its mock API `vi`.

## What's from the template

Created with `bunx create-nitro-ui@0.7.0 Basic --no-install`. Changed from the
generated app:

- `ios/` and `android/` are removed: tests don't need native projects, so the
  app can't be built or run from here.
- `package.json`: renamed, `workspaces` removed, and the native scripts
  (`postinstall`, `start`, `ios`, `android`) replaced with test scripts. Test
  tooling and `nitro-ui-testing-library` (`workspace:*`) are added as dev
  dependencies.
- `tsconfig.json`: adds Jest types.
- `.agents/` (the template's agent skills) and `src/assets/` are removed.
  `src/App.tsx` drops what used the assets: the logo `Image` and the Android
  tab icons (`android: undefined`). The iOS SF Symbol icons stay.
- `src/App.tsx` uses NitroUI's default text rendering and line limits, and has
  no comments, which the lint rules reject.
- `AGENTS.md`: a note at the top that this is a test fixture.
- Added: `src/components/` with their tests, the runner configs
  (`jest.config.cjs`, `babel.config.cjs`, `vitest.config.ts`, `bunfig.toml`)
  and `test/`.

`src/index.tsx` comes from the template. `App` isn't tested: its tabs come from `nitro-ui-navigation`,
which the testing library doesn't support yet.

## Re-creating it

The template changes with NitroUI releases, so re-create this example when
raising the NitroUI version:

1. Generate a new app outside the repo:
   `bunx create-nitro-ui@<version> Basic --no-install`.
2. Replace everything here except `src/components/`, `test/`, the runner
   configs and this README with the new app, then delete `ios/`, `android/`,
   `.agents/` and `src/assets/`.
3. Re-apply the changes listed above, and update the versions in this README.
4. From the repo root, run `bun install`, `bun run format` and
   `bun run test:examples`.
