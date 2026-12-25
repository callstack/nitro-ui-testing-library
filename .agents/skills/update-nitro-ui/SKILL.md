---
name: update-nitro-ui
description: Use when the maintainer wants NitroUI updated ("update NitroUI", "/update-nitro-ui", "move to NitroUI 0.7"). Gives one validated commit on a `chore/update-nitro-ui-<version>` branch that moves NitroUI, the example app's SDK and React to the release, and a report. Optional argument: the target version (default: latest).
---

# Update NitroUI

Move the repo to one NitroUI release in one commit. Never push, open a PR or
enable auto-merge. First read [AGENTS.md](../../../AGENTS.md): "Supported
versions", "Example app", "How NitroUI runs under test" and "Conventions".

The `nitro-ui` group of `bun scripts/check-deps.ts` lists what moves:
`nitro-ui-renderer`, `nitro-ui-harness`, the SDK in `examples/basic`, `create-nitro-ui`, and
`react` and `@types/react`, which follow the renderer's React and are never
chosen on their own.

## Steps

1. Check that the working tree is clean, fetch, and check that `main` is up
   to date. Run `bun scripts/check-deps.ts nitro-ui`. If it exits non-zero,
   report its output and stop without a branch.
2. Pick the target: the maintainer's version, else the latest
   `nitro-ui-renderer`. If the repo is already on it, report that and stop
   without a branch.
3. Run `npm view <pkg>@<version> version` for `nitro-ui-core`,
   `nitro-ui-navigation`, `nitro-ui-glass`, `nitro-links`, `nitro-ui-cli`,
   `nitro-ui-harness` and `create-nitro-ui`. If one has no release at the target, report it and stop
   without a branch.
4. Branch from `main`: `chore/update-nitro-ui-<version>`.
5. Diff NitroUI between the two release tags, see
   [Research](reference.md#research).
6. Run `NITRO_UI_VERSION=<version> ./scripts/use-latest-nitro-ui.sh`. It moves
   the renderer, the SDK and `react`, and checks for one React copy. Then run
   `bun add --dev --exact @types/react@<react>` in `packages/testing-library`
   and both examples. Leave `peerDependencies` to step 9.
7. Run `bun install`, then fix what the update breaks: fakes out of sync with
   the specs, removed or renamed APIs, root provider changes, types. Update
   tests and docs with the fix.
8. Bring `examples/basic` up to the new template, see
   [Example app](reference.md#example-app). In `examples/device`, replace
   `ios/` and `android/` with a new app's, see its README.
9. Decide the `nitro-ui-renderer` and `react` peer floors, see
   [Floor check](reference.md#floor-check).
10. Update the version mentions, see [Docs](reference.md#docs).
11. Run `bun run format`, then `bun run validate` (slow). Validation must
    pass, with one React copy.
12. Commit, see [Commit](reference.md#commit). If a fix needs a design
    decision or can't be made here, follow
    [Stop rules](reference.md#stop-rules) instead.
13. Report in chat: a table per package (old → new, floor raised or kept with
    evidence), the NitroUI changes that needed code changes, what changed in
    the example app, any stop, and the branch. Say that nothing was pushed.
