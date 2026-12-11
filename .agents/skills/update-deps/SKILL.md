---
name: update-deps
description: Use when the maintainer wants dependencies other than NitroUI updated ("update deps", "/update-deps", "bump Bun/Jest/Vitest/Babel/test-renderer/TypeScript/tsdown"). Gives a `chore/update-deps-YYYY-MM-DD` branch with one validated commit per dependency group, and a report. Optional argument: one group name. For NitroUI and React, use `update-nitro-ui`.
---

# Update deps

Update the tracked dependencies except NitroUI, one commit per group. Never
push, open a PR or enable auto-merge. First read
[AGENTS.md](../../../AGENTS.md): "Supported versions", "Tests" and
"Conventions". When NitroUI also has updates, run `update-nitro-ui` first, so
validation here covers the NitroUI version that ships.

`bun scripts/check-deps.ts [group]` tracks the packages and leaves releases
below a group's threshold alone. Process the groups in this order:

| Group     | Packages                                                      | Threshold |
| --------- | ------------------------------------------------------------- | --------- |
| `bun`     | root `packageManager`, `@types/bun`                           | patch+    |
| `runners` | `jest`, `babel-jest`, `@types/jest`, all `@babel/*`, `vitest` | minor+    |
| `runtime` | `test-renderer` (patch+), `pretty-format` (minor+)            | as noted  |
| `build`   | `typescript` (minor+), `tsdown` (any release)                 | as noted  |

- Skip the `nitro-ui` group. Never apply `listed` packages.
- A group updates its packages in every `package.json`.
- Jest, `babel-jest` and all `@babel/*` are one set: if one meets minor+, move
  all of them to latest. `@types/jest` and `vitest` use their own threshold.

## Steps

1. Check that the working tree is clean, fetch, and check that `main` is up
   to date. Run `bun scripts/check-deps.ts`, with the maintainer's group name
   if given (then process only that group). If it exits non-zero, or no group
   here meets its threshold, report that and stop without a branch.
2. Branch from `main`: `chore/update-deps-YYYY-MM-DD`.
3. For each group with updates, in table order:
   1. Read the release notes of each update.
   2. Apply the versions, see [Applying versions](reference.md#applying-versions).
   3. Run `bun install`, then fix what the update breaks: renamed APIs, types,
      config migrations for a runner major. Update tests and docs with the fix.
   4. `bun` group only: re-test the Bun limitations, see
      [Bun limitations](reference.md#bun-limitations).
   5. `test-renderer` and `pretty-format` only: see
      [Floor check](reference.md#floor-check).
   6. Search for the old version number and update the mentions, including
      the `test-renderer` floor in `AGENTS.md` ("Supported versions").
   7. Run `bun run format`, then `bun run validate` (slow). Validation must
      pass for this commit on its own.
   8. Commit, see [Commit](reference.md#commit), or stop the group, see
      [Stop rules](reference.md#stop-rules).
4. Report in chat: a table per package (old → new, action: floor raised,
   floor kept with evidence, listed only or skipped; outcome), the stops with
   their notes, the branch (or that the empty branch was deleted), the
   `nitro-ui` updates as work for `update-nitro-ui`, the listed-only updates,
   and, if `vendor/` still holds stale `test-renderer` tarballs, that deleting
   them is out of scope. Say that nothing was pushed.
