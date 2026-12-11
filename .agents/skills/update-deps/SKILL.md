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
| `runners`  | `jest`, `babel-jest`, `@types/jest`, all `@babel/*` (together), `vitest`                                               | minor+      |
| `runtime`  | `test-renderer` (patch+), `pretty-format` (minor+)                                                                     | as noted    |
| `build`    | `typescript` (minor+), `tsdown` (any release)                                                                          | as noted    |

`listed` packages (`@types/node`, website deps, `oxfmt`, `oxlint`,
`release-it`, the Node version in CI) are only reported, never applied. A
group updates every occurrence of its packages across the `package.json`
files.

## Procedure

1. **Preconditions.** The working tree is clean. Fetch, and make sure `main`
   is up to date. Run `bun scripts/check-deps.ts`. It exits non-zero on a
   React mismatch, a registry failure or a tracked package missing from the
   manifests: stop and report that, make no branch. If no group meets its
   threshold, report that and stop, with no branch.
2. **Branch** from `main`: `chore/update-deps-YYYY-MM-DD`.
3. **For each group with updates**, in the order above:
   1. Research. Read the release notes or changelog of each update. For
      NitroUI, run `bun run refs:update`, fetch the old and new release tags in
      `refs/nitro-ui` if they're missing, and diff them in
      `packages/nitro-ui-renderer/src/specs/` (mirrored by the fakes in
      `src/setup/` and `helpers/fake-*.ts`) and `src/renderRoot.ts` (new root
      contexts for `helpers/root-providers.tsx`).
   2. Apply the versions. Raise devDependency ranges to the new version (exact
      pins stay exact). For NitroUI use
      `NITRO_UI_VERSION=x.y.z ./scripts/use-latest-nitro-ui.sh`: it moves the
      renderer, the SDK and `react` (to what the renderer depends on) in one
      step, and checks for one React copy. Set `@types/react` to the same
      version by hand, in the library and in `examples/basic`. The script
      doesn't touch `peerDependencies`; decide those in the floor check below.
   3. `bun install`, then fix what breaks directly because of the update:
      fakes out of sync with NitroUI specs, renamed APIs, new root contexts,
      changed types, config migrations for a runner major. Update tests and
      docs with it.
   4. NitroUI only: re-create `examples/basic` from the new template. Follow
      its README, "Re-creating it" (`bunx create-nitro-ui@<version> Basic
      --no-install` in a temporary directory), re-apply every deliberate
      change it lists, keep `src/components/`, its tests, the runner configs
      and `test/`, and update its `create-nitro-ui@x.y.z` line and the list
      of changes.
   5. Bun only: re-test the two Bun limitations, see below.
   6. Update every hard-coded version mention, in this commit: root
      `README.md`, `AGENTS.md`, `website/docs/docs/start/intro.md`,
      `website/docs/docs/start/quick-start.mdx`,
      `website/docs/docs/guides/faq.mdx`, `examples/basic/README.md`. Search for
      the old version number to catch the rest.
   7. Floor check (`dependencies` and `peerDependencies` only: NitroUI,
      React, `test-renderer`, `pretty-format`), see below.
   8. `bun run format`, then `bun run validate` (it takes a while). It must
      pass for the commit on its own. For NitroUI, also confirm one React copy:
      `scripts/use-latest-nitro-ui.sh` ends with that check, and fails when
      there are several.
   9. Commit, or stop (see "Stop rules").
4. **Final report** in chat, then stop. Don't push.

## Floor check

Applies to `dependencies` and `peerDependencies`: keep the old floor if the
old version still works. Adapt the code to the new version first, then:

1. Stage everything (`git add -A`) so the intended state can be restored.
2. Install the floor version temporarily: for NitroUI,
   `NITRO_UI_VERSION=<floor> ./scripts/use-latest-nitro-ui.sh`; for
   `test-renderer` or `pretty-format`, `bun add --exact <package>@<floor>` in
   `packages/testing-library`.
3. Run the library's tests (`bun run test` in `packages/testing-library`).
4. Restore: `git checkout -- . && bun install`.

If it passes without compatibility code, keep the floor, and put the
evidence in the commit body ("floor 0.5.0 still passes the library's tests").
Raise the floor when the code now needs the new version (new API, relied-on
fix) or supporting both would need a version branch. Expect most NitroUI
updates to raise the floor, but check. For NitroUI the support statement stays
"only the latest is tested and supported". React's peer range follows the same
rule, and its pin is never chosen on its own. A floor check that fails for an
unrelated reason (flaky test): rerun once, and if it's still unclear, raise the
floor and say so in the report.

## Bun limitations

After a Bun update, re-test the two documented limitations: JSX snapshot
formatting (`expect.addSnapshotSerializer` is missing, so those tests are
skipped on Bun) and the `await expect(promise).rejects` stall under fake
timers. For each one that's fixed, re-enable the skipped tests, wire the
snapshot serializer if needed, and remove or rewrite the notes, in the Bun
commit. For each one that remains, update the version in the notes ("as of
Bun 1.4.6"). The notes are in AGENTS.md ("Tests"),
`website/docs/docs/start/quick-start.mdx`,
`website/docs/docs/guides/troubleshooting.mdx` and
`website/docs/docs/api/misc/async.mdx`. Check that `bun --version` is the
new version before running anything. If it isn't and you can't install it,
stop the group.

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

**Stop** a group when a fix needs a design decision: anything that would
change the library's public API or documented behavior (a new NitroUI feature
with no fake yet, a behavior change that tests deliberately encode). Also stop
the NitroUI group when a lockstep SDK package has no release at the renderer's
version. Don't decide those yourself.

- **NitroUI group stops:** run `git switch -c chore/update-nitro-ui-<version>`
  (the work moves with you), commit it as work in progress with a body that
  says what fails and what decision is needed, then `git switch` back to the
  `chore/update-deps-YYYY-MM-DD` branch, which is still at `main`, and
  continue with the other groups. Run `bun install` after switching.
- **Another group stops:** revert that group's changes (restore the files,
  delete the ones you added, `bun install`), note what failed and why, and
  continue with the next group.

The run ends with a branch of passing commits and at most one parked NitroUI
branch.

## Final report

Give the maintainer:

- A table per package: old to new, the action taken (floor raised, floor kept
  with evidence, listed only, skipped) and the outcome.
- Stops, with their notes, and the branches created (main update branch,
  parked NitroUI branch). Say that nothing was pushed.
- The listed-only updates from the script.
- A note on `vendor/` if its stale `test-renderer` tarballs are still there:
  deleting them is out of scope.
