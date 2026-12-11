# Update deps: reference

## Applying versions

Run these in each manifest that has the package (`packages/testing-library`,
`examples/basic`, the root, and `website` for `typescript`):

- devDependency: `bun add --dev <pkg>@^x.y.z`, keeping the range's prefix, or
  `bun add --dev --exact <pkg>@x.y.z` for an exact pin. Edit the root
  `packageManager` (`bun@x.y.z`) by hand.
- `dependencies` (`test-renderer`, `pretty-format`): run `bun update <pkg>` in
  the library to move the lock and keep the range. If Bun rewrote the range in
  `package.json`, restore it by hand and run `bun install`. A new major outside
  the range changes the range (the floor).

## Floor check

Keep the old floor of `test-renderer` or `pretty-format` while the old
version passes the library's tests without compatibility code. Adapt the code
first, then:

- The code uses an API the floor version doesn't have: skip the test run,
  raise the floor, and name the API in the commit body.
- Otherwise run the floor version:
  1. `git add -A`, so the intended state can be restored.
  2. `bun add --exact <package>@<floor>` in `packages/testing-library`.
  3. `bun run test` in `packages/testing-library`.
  4. `git checkout -- . && git clean -fd && bun install` (no `-x`: keep
     `node_modules`).

Outcomes:

- Passes: keep the floor. Write the evidence in the commit body ("floor 1.3.3
  still passes the library's tests").
- Fails because the code needs the new version, or because supporting both
  would need a version branch: raise the floor.
- Fails for an unrelated reason (a flaky test): rerun once. If still unclear,
  raise the floor and say so in the report.

## Bun limitations

Install the target Bun first (`bun --version` may be older): `bun upgrade`, or
`curl -fsSL https://bun.sh/install | bash -s "bun-vX.Y.Z"` for an exact
version. If it won't install, stop the group.

Re-test each limitation with a throwaway test in
`packages/testing-library/src/__tests__/`. Run it with `bun test <file>` in
the package, then delete it.

- Snapshot serializer: call `expect.addSnapshotSerializer(...)`. If it throws
  or is missing, the limitation remains. Otherwise check that a JSX snapshot
  of `toJSON()` prints as JSX.
- `rejects` stall: with `jest.useFakeTimers()`, start a pending app timer
  (`setTimeout(() => {}, 60_000)`), then run
  `await expect(waitFor(() => { throw new Error('x') }, { timeout: 100 })).rejects.toThrow('x')`.
  If it finishes at once, it's fixed. If it hits the 5 second test timeout,
  the limitation remains.

For a fixed limitation, in the Bun commit: re-enable its skipped Bun tests (grep
for the skip), wire the snapshot serializer if needed, and remove or rewrite
its notes. For a remaining one, update the version in its notes ("as of Bun
1.4.6"). The notes are in `AGENTS.md` ("Tests"),
`website/docs/docs/start/quick-start.mdx`,
`website/docs/docs/guides/troubleshooting.mdx` and
`website/docs/docs/api/misc/async.mdx`.

## Commit

- `chore:` when only devDependencies change (runners, Babel, TypeScript,
  tsdown, Bun).
- `feat:` when a `dependencies` range changes, such as a raised
  `test-renderer` floor. The body says what users must change.
- `fix:` when the update fixes behavior users see, such as a removed Bun
  limitation.

Subjects follow the existing style: `chore: update Bun to 1.4.6`,
`chore: update Babel to 8.1.5`. Never use `!` or `BREAKING CHANGE`: the
library is 0.x, and a breaking marker could bump it to 1.0.0. Add the commit
attribution your environment asks for.

## Stop rules

Stop a group when:

- a fix needs a design decision: a change to the library's public API or
  documented behavior, such as a behavior change that tests deliberately
  encode. Don't decide it yourself.
- a fix can't be made here, such as an upstream regression. Name the
  upstream issue to file or watch in the report.

To stop a group, run `git reset --hard && git clean -fd && bun install` (no
`-x`: keep `node_modules`), note what failed and why, and continue with the
next group. If no group lands a commit, delete the empty branch
(`git branch -d chore/update-deps-YYYY-MM-DD`).
