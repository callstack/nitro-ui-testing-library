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

- TODO: install, build, test, typecheck and format commands, once the package
  manager and tooling are set up.

## Conventions

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/):
  `<type>: <lowercase summary>`, e.g. `feat: add render helper`.
  Common types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `ci`.
- Code style matches upstream NitroUI: single quotes, no semicolons (to be
  enforced by oxfmt).
