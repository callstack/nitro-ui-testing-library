---
name: update-deps
description: Use when the maintainer wants the key dependencies other than NitroUI updated ("update deps", "/update-deps", "bump Bun/Jest/Vitest/Babel/test-renderer/TypeScript/tsdown"). Checks what is outdated with `scripts/check-deps.ts`, applies updates group by group on a `chore/update-deps-YYYY-MM-DD` branch with one validated commit per group, and stops before pushing. An optional group name limits the run. NitroUI and React are the `update-nitro-ui` skill's job.
---

# Update deps

Updates the dependencies this repo tracks, except NitroUI, one group per
commit, and leaves the branch for the maintainer to review and push. Never
push, open a PR or enable auto-merge.

NitroUI, the example app's SDK and React move together with the
`update-nitro-ui` skill, not here. Run it first when both have updates, so
this run's validation covers the NitroUI version that ships.

The version rules are in [AGENTS.md](../../../AGENTS.md): "Supported
versions" (floor policy), "Tests" (Bun limitations) and "Conventions"
(commits). Read them first. They are not repeated here.

## Groups

`bun scripts/check-deps.ts [group]` holds the table of tracked packages and
their thresholds. A release below a group's threshold is left alone. Process
groups in this order:

| Group     | Packages                                                      | Threshold |
| --------- | ------------------------------------------------------------- | --------- |
| `bun`     | root `packageManager`, `@types/bun`                           | patch+    |
| `runners` | `jest`, `babel-jest`, `@types/jest`, all `@babel/*`, `vitest` | minor+    |
| `runtime` | `test-renderer` (patch+), `pretty-format` (minor+)            | as noted  |
| `build`   | `typescript` (minor+), `tsdown` (any release)                 | as noted  |

The script also reports the `nitro-ui` group: skip it here, and mention its
updates in the report as work for `update-nitro-ui`. `listed` packages
(`@types/node`, website deps, `oxfmt`, `oxlint`, `release-it`, the Node
version in CI) are only reported, never applied. A group updates every
occurrence of its packages across the `package.json` files.

In `runners`, Jest, `babel-jest` and every `@babel/*` package are one set: if
any of them meets minor+, bump all of them to latest together, even those
below the threshold (the script prints a note when only part of the set is
flagged). `@types/jest` and `vitest` follow their own threshold.

## Procedure

1. **Preconditions.** The working tree is clean. Fetch, and make sure `main`
   is up to date. Run `bun scripts/check-deps.ts`, passing the group name if
   the maintainer gave one (`/update-deps runners`): then process only that
   group in the steps below. The script exits non-zero on a React mismatch, a
   registry failure or a tracked package missing from the manifests: stop and
   report that, make no branch. If no group here meets its threshold, report
   that and stop, with no branch.
2. **Branch** from `main`: `chore/update-deps-YYYY-MM-DD`.
3. **For each group with updates**, in the order above:
   1. Research. Read the release notes or changelog of each update.
   2. Apply the versions, see "Applying versions".
   3. `bun install`, then fix what breaks directly because of the update:
      renamed APIs, changed types, config migrations for a runner major.
      Update tests and docs with it.
   4. Bun only: re-test the two Bun limitations, see "Bun limitations".
   5. Floor check (`dependencies` only: `test-renderer`, `pretty-format`),
      see "Floor check".
   6. Update hard-coded version mentions: search for the old version number,
      and the `test-renderer` floor in `AGENTS.md` ("Supported versions").
   7. `bun run format`, then `bun run validate` (it takes a while). It must
      pass for the commit on its own.
   8. Commit, or stop (see "Stop rules").
4. **Final report** in chat, then stop. Don't push.

## Applying versions

Run these in each manifest that has the package (`packages/testing-library`,
`examples/basic`, the root, `website` for `typescript`):

- **devDependency:** raise the range to the new version, with the same prefix.
  `bun add --dev <pkg>@^x.y.z`, or `bun add --dev --exact <pkg>@x.y.z` for an
  exact pin. This also refreshes `bun.lock`. The root `packageManager` is
  edited by hand (`bun@x.y.z`).
- **`dependencies` where the floor is kept** (`test-renderer`,
  `pretty-format`): refresh the lock to the new version but keep the range.
  Run `bun update <pkg>` in the library, then confirm the range in
  `package.json` is unchanged and restore it by hand if Bun rewrote it, then
  `bun install`. If the new version is a major outside the range, the range
  (the floor) has to change.

## Floor check

Applies to `test-renderer` and `pretty-format`: keep the old floor if the old
version still works. Adapt the code to the new version first.

Skip the test run when the adapted code uses an API the floor version doesn't
have: it can only fail. Raise the floor, and name the API in the commit body
as the evidence. Otherwise:

1. Stage everything (`git add -A`) so the intended state can be restored.
2. Install the floor version temporarily: `bun add --exact <package>@<floor>`
   in `packages/testing-library`.
3. Run the library's tests (`bun run test` in `packages/testing-library`).
4. Restore the staged state: `git checkout -- . && git clean -fd && bun
   install` (no `-x`: keep ignored files such as `node_modules`).

If it passes without compatibility code, keep the floor, and put the
evidence in the commit body ("floor 1.3.3 still passes the library's tests").
Raise the floor when the code now needs the new version (new API, relied-on
fix) or supporting both would need a version branch. A floor check that
fails for an unrelated reason (flaky test): rerun once, and if it's still
unclear, raise the floor and say so in the report.

## Bun limitations

First make `bun --version` the target version (it may be older than the one
you're updating to): `bun upgrade`, or
`curl -fsSL https://bun.sh/install | bash -s "bun-vX.Y.Z"` for an exact
version. If you can't install it, stop the group.

Then re-test the two documented limitations with a throwaway test in
`packages/testing-library/src/__tests__/` (run it with `bun test <file>` in
the package, delete it afterwards):

- **Snapshot serializer:** a test that calls
  `expect.addSnapshotSerializer(...)`. If it throws or the function is
  missing, the limitation remains. If it exists, check that a JSX snapshot of
  `toJSON()` is formatted as JSX.
- **`rejects` stall:** with `jest.useFakeTimers()`, start an app timer that
  stays pending (`setTimeout(() => {}, 60_000)`), then
  `await expect(waitFor(() => { throw new Error('x') }, { timeout: 100 })).rejects.toThrow('x')`.
  If it finishes at once, it's fixed. If the test times out (5 seconds), the
  limitation remains.

For each one that's fixed, re-enable the skipped Bun tests if there are any
(grep the tests for the skip first), wire the snapshot serializer if needed,
and remove or rewrite the notes, in the Bun commit. For each one that
remains, update the version in the notes ("as of Bun 1.4.6"). The notes are in
AGENTS.md ("Tests"), `website/docs/docs/start/quick-start.mdx`,
`website/docs/docs/guides/troubleshooting.mdx` and
`website/docs/docs/api/misc/async.mdx`.

## Commit types

Conventional Commits, picked by who is affected:

- `chore:` when only devDependencies change (runners, Babel, TypeScript,
  tsdown, Bun).
- `feat:` when a `dependencies` range changes (for example a raised
  test-renderer floor). The body says what users need to change.
- `fix:` when the update fixes behavior users see (for example a removed Bun
  limitation).
- Never `!` or `BREAKING CHANGE`: the library is 0.x and a breaking marker
  could bump it to 1.0.0.

Subjects follow the existing style: `chore: update Bun to 1.4.6`,
`chore: update Babel to 8.1.5`. Add the commit attribution your environment
asks for.

## Stop rules

**Stop** a group when:

- a fix needs a design decision: anything that would change the library's
  public API or documented behavior (a behavior change that tests
  deliberately encode). Don't decide it yourself;
- something fails that needs no design decision but can't be fixed here (an
  upstream regression). Say in the report which upstream issue to file or
  watch.

To stop a group, revert its changes with
`git reset --hard && git clean -fd && bun install` (no `-x`: keep ignored
files such as `node_modules`), note what failed and why, and continue with
the next group. If no group lands a commit, delete the empty branch
(`git branch -d chore/update-deps-YYYY-MM-DD`) and say so in the report.

## Final report

Give the maintainer:

- A table per package: old to new, the action taken (floor raised, floor kept
  with evidence, listed only, skipped) and the outcome.
- Stops, with their notes, and the branch (or that the empty branch was
  deleted). Say that nothing was pushed.
- NitroUI updates the script reported, as work for `update-nitro-ui`.
- The listed-only updates from the script.
- A note on `vendor/` if its stale `test-renderer` tarballs are still there:
  deleting them is out of scope.
