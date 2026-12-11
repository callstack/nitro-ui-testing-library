---
name: update-deps
description: Use when the maintainer wants the key dependencies updated ("update deps", "/update-deps", "update NitroUI", "bump Bun/Jest/Vitest/test-renderer"). Checks what is outdated with `scripts/check-deps.ts`, applies updates group by group on a `chore/update-deps-YYYY-MM-DD` branch with one validated commit per group, and stops before pushing. An optional group name limits the run.
---

# Update deps

Updates the dependencies this repo tracks, one group per commit, and leaves
the branch for the maintainer to review and push. Never push, open a PR or
enable auto-merge.

The version rules are in [AGENTS.md](../../../AGENTS.md): "Supported
versions" (floor policy, React pin), "Example app", "Tests" (Bun
limitations), "How NitroUI runs under test" (what to re-sync) and
"Conventions" (commits). Read them first. They are not repeated here.

## Groups

`bun scripts/check-deps.ts [group]` holds the table of tracked packages and
their thresholds. A release below a group's threshold is left alone. Process
groups in this order:

| Group      | Packages                                                                                                               | Threshold   |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- | ----------- |
| `nitro-ui` | `nitro-ui-renderer` and the SDK in `examples/basic`, `create-nitro-ui`; `react` and `@types/react` follow the renderer | any release |
| `bun`      | root `packageManager`, `@types/bun`                                                                                    | patch+      |
| `runners`  | `jest`, `babel-jest`, `@types/jest`, all `@babel/*`, `vitest`                                                          | minor+      |
| `runtime`  | `test-renderer` (patch+), `pretty-format` (minor+)                                                                     | as noted    |
| `build`    | `typescript` (minor+), `tsdown` (any release)                                                                          | as noted    |

`listed` packages (`@types/node`, website deps, `oxfmt`, `oxlint`,
`release-it`, the Node version in CI) are only reported, never applied. A
group updates every occurrence of its packages across the `package.json`
files.

In `runners`, Jest, `babel-jest` and every `@babel/*` package are one set: if
any of them meets minor+, bump all of them to latest together, even those
below the threshold (the script prints a note when only part of the set is
flagged). `@types/jest` and `vitest` follow their own threshold.

## Procedure

1. **Preconditions.** The working tree is clean. Fetch, and make sure `main`
   is up to date. Run `bun scripts/check-deps.ts`, passing the group name if
   the maintainer gave one (`/update-deps nitro-ui`): then process only that
   group in the steps below. The script exits non-zero on a React mismatch, a
   registry failure or a tracked package missing from the manifests: stop and
   report that, make no branch. If no group meets its threshold, report that
   and stop, with no branch.
2. **Branch** from `main`: `chore/update-deps-YYYY-MM-DD`.
3. **For each group with updates**, in the order above:
   1. Research. Read the release notes or changelog of each update. For
      NitroUI, see "NitroUI research".
   2. Apply the versions, see "Applying versions".
   3. `bun install`, then fix what breaks directly because of the update:
      fakes out of sync with NitroUI specs, renamed APIs, new root contexts,
      changed types, config migrations for a runner major. Update tests and
      docs with it.
   4. NitroUI only: re-create `examples/basic` from the new template. Follow
      its README, "Re-creating it" (`bunx create-nitro-ui@<version> Basic
      --no-install` in a temporary directory), re-apply every deliberate
      change it lists, keep `src/components/`, its tests, the runner configs
      and `test/`, and update its `create-nitro-ui@x.y.z` line and the list
      of changes. The template can overwrite pins, so afterwards re-run
      `bun scripts/check-deps.ts nitro-ui` (no React mismatch, the SDK at the
      new version) and the single-React-copy check: re-run
      `NITRO_UI_VERSION=x.y.z ./scripts/use-latest-nitro-ui.sh`, which ends
      with it and fails when there are several copies. Then `bun install`.
   5. Bun only: re-test the two Bun limitations, see "Bun limitations".
   6. Floor check (`dependencies` and `peerDependencies` only: NitroUI,
      React, `test-renderer`, `pretty-format`), see "Floor check".
   7. Update hard-coded version mentions, see "Docs".
   8. `bun run format`, then `bun run validate` (it takes a while). It must
      pass for the commit on its own. For NitroUI it also needs one React copy
      (see step 4).
   9. Commit, or stop (see "Stop rules").
4. **Final report** in chat, then stop. Don't push.

## NitroUI research

Before editing anything, check that every lockstep SDK package has the
renderer's version: `npm view <pkg>@<version> version` for `nitro-ui-core`,
`nitro-ui-navigation`, `nitro-ui-glass`, `nitro-links`, `nitro-ui-cli` and
`create-nitro-ui`. If one is missing, stop the NitroUI group (see "Stop
rules").

Then run `bun run refs:update`. `refs/nitro-ui` is a shallow clone of `main`,
so fetch the two release tags (named `vX.Y.Z`, like `v0.5.0`) if they're
missing:

```bash
git -C refs/nitro-ui fetch --depth 1 origin tag v0.5.0 tag v0.6.0
git -C refs/nitro-ui diff v0.5.0 v0.6.0 -- packages/nitro-ui-renderer/src/specs packages/nitro-ui-renderer/src/renderRoot.ts
```

Specs are mirrored by the fakes in `src/setup/` and `helpers/fake-*.ts`;
`renderRoot.ts` shows new root contexts for `helpers/root-providers.tsx`. If
the tag format differs, check `git -C refs/nitro-ui ls-remote --tags origin`.

## Applying versions

Run these in each manifest that has the package (`packages/testing-library`,
`examples/basic`, the root, `website` for `typescript`):

- **devDependency:** raise the range to the new version, with the same prefix.
  `bun add --dev <pkg>@^x.y.z`, or `bun add --dev --exact <pkg>@x.y.z` for an
  exact pin. This also refreshes `bun.lock`. The root `packageManager` is
  edited by hand (`bun@x.y.z`).
- **NitroUI:** `NITRO_UI_VERSION=x.y.z ./scripts/use-latest-nitro-ui.sh` moves
  the renderer, the SDK and `react` (to what the renderer depends on) in one
  step, and checks for one React copy. Set `@types/react` to the same version
  by hand (`bun add --dev --exact @types/react@<react>` in the library and
  the example). The script doesn't touch `peerDependencies`; decide those in
  the floor check.
- **`dependencies` where the floor is kept** (`test-renderer`,
  `pretty-format`): refresh the lock to the new version but keep the range.
  Run `bun update <pkg>` in the library, then confirm the range in
  `package.json` is unchanged and restore it by hand if Bun rewrote it, then
  `bun install`. If the new version is a major outside the range, the range
  (the floor) has to change.

## Floor check

Applies to `dependencies` and `peerDependencies`: keep the old floor if the
old version still works. Adapt the code to the new version first, then:

1. Stage everything (`git add -A`) so the intended state can be restored.
2. Install the floor version temporarily: for NitroUI,
   `NITRO_UI_VERSION=<floor> ./scripts/use-latest-nitro-ui.sh`; for
   `test-renderer` or `pretty-format`, `bun add --exact <package>@<floor>` in
   `packages/testing-library`.
3. Run the library's tests (`bun run test` in `packages/testing-library`).
4. Restore the staged state: `git checkout -- . && git clean -fd && bun
   install` (no `-x`: keep ignored files such as `node_modules`).

If it passes without compatibility code, keep the floor, and put the
evidence in the commit body ("floor 0.5.0 still passes the library's tests").
Raise the floor (and the peer range) when the code now needs the new version
(new API, relied-on fix) or supporting both would need a version branch.
Expect most NitroUI updates to raise the floor, but check. For NitroUI the
support statement stays "only the latest is tested and supported". React's
peer range follows the same rule, and its pin is never chosen on its own. A
floor check that fails for an unrelated reason (flaky test): rerun once, and
if it's still unclear, raise the floor and say so in the report.

## Docs

Update version mentions in the commit that changes the version, in two kinds:

- **Currently tested:** the version we test against. Update them with the
  update: the NitroUI and React bullets in `AGENTS.md` ("Supported
  versions"), `README.md` ("Only the latest NitroUI release is supported,
  currently ..."), `website/docs/docs/start/intro.md`,
  `website/docs/docs/guides/faq.mdx`, and the `create-nitro-ui@x.y.z` line in
  `examples/basic/README.md`.
- **Floor:** the minimum version users need, in
  `website/docs/docs/start/quick-start.mdx` ("`nitro-ui-renderer` (0.5.0 or
  newer) and `react` (19.3 ...)"). Change these only after the floor check
  decides, to match the peer ranges in `packages/testing-library/package.json`.

Search for the old version number to catch the rest.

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
  tsdown, Bun, a NitroUI update that keeps every floor).
- `feat:` when a `dependencies` or `peerDependencies` range changes (for
  example a raised NitroUI or test-renderer floor). The body says what users
  need to change.
- `fix:` when the update fixes behavior users see (for example a removed Bun
  limitation).
- Never `!` or `BREAKING CHANGE`: the library is 0.x and a breaking marker
  could bump it to 1.0.0.

Subjects follow the existing style: `chore: update NitroUI to 0.6.0`,
`chore: update Bun to 1.4.6`. Add the commit attribution your environment
asks for.

## Stop rules

**Stop** a group when:

- a fix needs a design decision: anything that would change the library's
  public API or documented behavior (a new NitroUI feature with no fake yet,
  a behavior change that tests deliberately encode). Don't decide it
  yourself;
- a lockstep SDK package has no release at the renderer's version;
- something fails that needs no design decision but can't be fixed here (an
  upstream regression). Stop the same way, and say in the report which
  upstream issue to file or watch.

What to do when stopping:

- **NitroUI group stops:** run `git switch -c chore/update-nitro-ui-<version>`
  (the work moves with you), commit it as work in progress with the subject
  `chore: wip update NitroUI to x.y.z` and a body that says what fails and
  what decision is needed, then `git switch` back to the
  `chore/update-deps-YYYY-MM-DD` branch, which is still at `main`, run
  `bun install`, and continue with the other groups. If nothing else lands
  on it (no other group had updates or all stopped), delete that empty branch
  (`git branch -d chore/update-deps-YYYY-MM-DD`) and say so in the report.
- **Another group stops:** revert that group's changes with
  `git reset --hard && git clean -fd && bun install` (no `-x`: keep ignored
  files such as `node_modules`), note what failed and why, and continue with
  the next group.

The run ends with a branch of passing commits and at most one parked NitroUI
branch.

## Final report

Give the maintainer:

- A table per package: old to new, the action taken (floor raised, floor kept
  with evidence, listed only, skipped) and the outcome.
- Stops, with their notes, and the branches created (main update branch,
  parked NitroUI branch, or that the empty update branch was deleted). Say
  that nothing was pushed.
- The listed-only updates from the script.
- A note on `vendor/` if its stale `test-renderer` tarballs are still there:
  deleting them is out of scope.
