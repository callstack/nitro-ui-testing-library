# AGENTS.md

Guidance for AI coding agents working in this repository.

## Purpose

`nitro-ui-testing-library` is a Testing Library for **NitroUI** apps (NitroUI is a
React-based framework for building native mobile apps, similar in spirit to React
Native). It renders components with
[test-renderer](https://github.com/mdjastrzebski/test-renderer) and supports Jest,
Vitest and Bun's test runner.

## Status

This repository is being ported, step by step, from the proof of concept at
`~/Development/OpenSource/nitro-ui-workspace/packages/nitro-ui-testing-library`.
Treat the POC as read-only reference: port code here deliberately, in small
reviewed steps, rather than copying it wholesale.

## Common tasks

This repo uses [Bun](https://bun.com) as its package manager, like the rest of
the NitroUI ecosystem.

- Install dependencies: `bun install`. `bunfig.toml` sets the isolated linker,
  so code can only import dependencies declared in `package.json`. Don't switch
  it to hoisted to work around a missing dependency: declare the dependency.
- Typecheck: `bun run typecheck`
- Format with [oxfmt](https://oxc.rs/docs/guide/usage/formatter): `bun run format`
  (check only: `bun run format:check`). Run it before committing.
- Run tests: `bun run test` runs Jest, then Vitest, then `bun test`. To run one
  runner, use `bun run test:jest`, `bun run test:vitest` or `bun run test:bun`.
  Plain `bun test` runs only Bun's runner.

## Tests

- Tests live in `src/**/__tests__/*.test.{ts,tsx}`, and every file must pass on
  all three runners.
- Use the runner globals (`test`, `expect`, `jest.fn()`, `jest.spyOn()`) rather
  than importing from `@jest/globals`, `vitest` or `bun:test`. On Vitest,
  `test/vitest-jest-compat.ts` maps `jest` to `vi`.
- Jest compiles TypeScript and JSX with Babel (`babel.config.cjs`). Vitest and
  Bun compile them natively.

The library must keep working under Jest and Vitest on Node, not just Bun.
Don't use Bun-only APIs (`Bun.*`, `bun:*`) in library code outside the Bun
test-runner setup.

## Conventions

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/):
  `<type>: <lowercase summary>`, e.g. `feat: add render helper`.
  Common types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `ci`.
- Code style matches upstream NitroUI: single quotes, no semicolons, enforced by oxfmt.
