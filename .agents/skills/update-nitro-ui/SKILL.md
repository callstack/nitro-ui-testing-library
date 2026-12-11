---
name: update-nitro-ui
description: Use when the maintainer wants NitroUI updated ("update NitroUI", "/update-nitro-ui", "move to NitroUI 0.7"). Moves `nitro-ui-renderer`, the SDK in `examples/basic` and React to a NitroUI release, adapts the fakes and docs, re-creates the example app, decides the peer floor, and leaves one validated commit on a `chore/update-nitro-ui-<version>` branch. Stops before pushing. An optional version picks the release (default: latest).
---

# Update NitroUI

Moves the repo to a new NitroUI release in one commit, and leaves the branch
for the maintainer to review and push. Never push, open a PR or enable
auto-merge. Other dependencies are the `update-deps` skill's job.

The version rules are in [AGENTS.md](../../../AGENTS.md): "Supported
versions" (floor policy, React pin), "Example app", "How NitroUI runs under
test" (what to re-sync) and "Conventions" (commits). Read them first. They
are not repeated here.

## What moves

`bun scripts/check-deps.ts nitro-ui` reports the group: `nitro-ui-renderer`
in the library, the SDK in `examples/basic` (`nitro-ui-core`,
`nitro-ui-navigation`, `nitro-ui-glass`, `nitro-links`, `nitro-ui-cli`), the
`create-nitro-ui` template, and `react` and `@types/react`, which follow the
version `nitro-ui-renderer` depends on and are never chosen on their own.
Every NitroUI release counts.

## Procedure

1. **Preconditions.** The working tree is clean. Fetch, and make sure `main`
   is up to date. Run `bun scripts/check-deps.ts nitro-ui`. It exits non-zero
   on a React mismatch, a registry failure or a tracked package missing from
   the manifests: stop and report that, make no branch. The target is the
   version the maintainer gave, else the latest `nitro-ui-renderer`. If the
   repo is already on it, report that and stop, with no branch.
2. **Branch** from `main`: `chore/update-nitro-ui-<version>`.
3. **Research**, see "Research".
4. **Apply the versions**, see "Applying versions".
5. `bun install`, then fix what breaks directly because of the update: fakes
   out of sync with NitroUI specs, renamed or removed APIs, new root
   contexts, changed types. Update tests and docs with it.
6. **Bring `examples/basic` up to the new template**, see "Example app".
7. **Floor check**, see "Floor check".
8. Update hard-coded version mentions, see "Docs".
9. `bun run format`, then `bun run validate` (it takes a while). It must
   pass, with one React copy (see "Example app").
10. Commit (see "Commit"), or stop (see "Stop rules").
11. **Final report** in chat, then stop. Don't push.

## Research

Check that every lockstep SDK package has the renderer's version:
`npm view <pkg>@<version> version` for `nitro-ui-core`, `nitro-ui-navigation`,
`nitro-ui-glass`, `nitro-links`, `nitro-ui-cli` and `create-nitro-ui`. If one
is missing, stop (see "Stop rules") before editing anything.

Then run `bun run refs:update`. It skips a checkout with local changes and
exits 1. That's fine here: the diff below needs only the release tags, not an
up-to-date `main`. `refs/nitro-ui` is a shallow clone of `main`, so fetch the
two release tags (named `vX.Y.Z`, like `v0.5.0`) if they're missing:

```bash
git -C refs/nitro-ui fetch --depth 1 origin tag v0.5.0 tag v0.6.0
git -C refs/nitro-ui diff v0.5.0 v0.6.0 -- packages/nitro-ui-renderer/src/specs packages/nitro-ui-renderer/src/renderRoot.ts packages/nitro-ui-renderer/src/testing.ts packages/nitro-ui-renderer/src/RootProviders.tsx packages/nitro-ui-renderer/src/index.ts
```

Specs are mirrored by the fakes in `src/setup/` and `helpers/fake-*.ts`. The
root providers, `testing.ts` and `renderRoot.ts` show what
`helpers/root-providers.tsx` and `helpers/test-renderer-context.ts` must
provide. `index.ts` shows removed or renamed exports that tests and the
example may use. If the tag format differs, check
`git -C refs/nitro-ui ls-remote --tags origin`.

## Applying versions

`NITRO_UI_VERSION=x.y.z ./scripts/use-latest-nitro-ui.sh` moves the renderer,
the SDK and `react` (to what the renderer depends on) in one step, and checks
for one React copy. Set `@types/react` to the same version by hand
(`bun add --dev --exact @types/react@<react>` in the library and the
example). The script doesn't touch `peerDependencies`; decide those in the
floor check.

## Example app

First see what the template changed: generate the old and the new version
in a temporary directory and diff them, leaving out what the example deletes:

```bash
bunx create-nitro-ui@<old> Basic --no-install   # in old/
bunx create-nitro-ui@<new> Basic --no-install   # in new/
diff -r -x ios -x android -x .agents -x assets old/Basic new/Basic
```

If only the NitroUI version pins differ, `use-latest-nitro-ui.sh` already
applied them: update the `create-nitro-ui@x.y.z` line in
`examples/basic/README.md` and skip the re-creation.

Otherwise re-create `examples/basic` from the new template. Follow its
README, "Re-creating it", re-apply every deliberate change it lists, keep
`src/components/`, its tests, the runner configs and `test/`, and update its
`create-nitro-ui@x.y.z` line and the list of changes.

The template can overwrite pins, so afterwards re-run
`bun scripts/check-deps.ts nitro-ui` (no React mismatch, the SDK at the new
version) and the single-React-copy check: re-run
`NITRO_UI_VERSION=x.y.z ./scripts/use-latest-nitro-ui.sh`, which ends with it
and fails when there are several copies. Then `bun install`.

## Floor check

Applies to the `nitro-ui-renderer` and `react` peer ranges: keep the old
floor if the old version still works. Adapt the code to the new version
first.

Skip the test run when the adapted code imports something the floor version
doesn't have (an export or entry point new in this release, such as
`nitro-ui-renderer/testing` in 0.6.0): it can only fail. Raise the floor, and
name the missing import in the commit body as the evidence. Otherwise:

1. Stage everything (`git add -A`) so the intended state can be restored.
2. Install the floor version temporarily:
   `NITRO_UI_VERSION=<floor> ./scripts/use-latest-nitro-ui.sh`.
3. Run the library's tests (`bun run test` in `packages/testing-library`).
4. Restore the staged state: `git checkout -- . && git clean -fd && bun
   install` (no `-x`: keep ignored files such as `node_modules`).

If it passes without compatibility code, keep the floor, and put the
evidence in the commit body ("floor 0.5.0 still passes the library's tests").
Raise the floor (and the peer range) when the code now needs the new version
(new API, relied-on fix) or supporting both would need a version branch.
Expect most NitroUI updates to raise the floor, but check. The support
statement stays "only the latest is tested and supported". React's peer
range follows the same rule. A floor check that fails for an unrelated
reason (flaky test): rerun once, and if it's still unclear, raise the floor
and say so in the report.

## Docs

Update version mentions in the same commit, in two kinds:

- **Currently tested:** the version we test against: the NitroUI and React
  bullets in `AGENTS.md` ("Supported versions"), `README.md` ("Only the
  latest NitroUI release is supported, currently ..."),
  `website/docs/docs/start/intro.md`, `website/docs/docs/guides/faq.mdx`, and
  the `create-nitro-ui@x.y.z` line in `examples/basic/README.md`.
- **Floor:** the minimum version users need, in
  `website/docs/docs/start/quick-start.mdx` ("`nitro-ui-renderer` (0.5.0 or
  newer) and `react` (19.3 ...)"). Change these only after the floor check
  decides, to match the peer ranges in `packages/testing-library/package.json`.

If the update changes how `render()` provides the root or which fakes
exist, update "How NitroUI runs under test" in `AGENTS.md` too. Search for
the old version number to catch the rest.

## Commit

Conventional Commits, picked by who is affected:

- `chore: update NitroUI to x.y.z` when every floor is kept.
- `feat: update NitroUI to x.y.z` when a peer range changes. The body says
  what users need to change ("Apps need nitro-ui-renderer x.y.z or newer").
- Never `!` or `BREAKING CHANGE`: the library is 0.x and a breaking marker
  could bump it to 1.0.0.

The body also says what changed in NitroUI that needed code changes, and the
floor decision with its evidence. Add the commit attribution your
environment asks for.

## Stop rules

**Stop** when:

- a fix needs a design decision: anything that would change the library's
  public API or documented behavior (a new NitroUI feature with no fake yet,
  a behavior change that tests deliberately encode). Don't decide it
  yourself;
- a lockstep SDK package has no release at the renderer's version;
- something fails that needs no design decision but can't be fixed here (an
  upstream regression). Say in the report which upstream issue to file or
  watch.

Before editing anything (a missing SDK release): delete the empty branch and
report. Otherwise commit the work as work in progress on the branch, with
the subject `chore: wip update NitroUI to x.y.z` and a body that says what
fails and what decision is needed.

## Final report

Give the maintainer:

- A table per package: old to new, and the action taken (floor raised, floor
  kept with evidence).
- What changed in NitroUI that needed code changes, and what the example
  re-creation changed.
- A stop, with its note, if there was one.
- The branch, and that nothing was pushed.
