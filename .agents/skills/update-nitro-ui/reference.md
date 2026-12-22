# Update NitroUI: reference

## Research

Run `bun run refs:update`. If it exits 1 because `refs/nitro-ui` has local
changes, continue: the diff needs only the release tags. `refs/nitro-ui` is a
shallow clone, so fetch the tags if they're missing, then diff:

```bash
git -C refs/nitro-ui fetch --depth 1 origin tag v0.5.0 tag v0.6.0
git -C refs/nitro-ui diff v0.5.0 v0.6.0 -- packages/nitro-ui-renderer/src/specs packages/nitro-ui-renderer/src/renderRoot.ts packages/nitro-ui-renderer/src/testing.ts packages/nitro-ui-renderer/src/RootProviders.tsx packages/nitro-ui-renderer/src/index.ts
git -C refs/nitro-ui diff v0.5.0 v0.6.0 -- '*/HybridScrollView.swift' '*/HybridScrollViewContent.swift' '*/HybridScrollView.kt' '*/HybridScrollViewContent.kt' '*/Components/View.swift'
```

- `specs/`: the fakes in `src/setup/` and `helpers/fake-*.ts` mirror them.
- `RootProviders.tsx`, `testing.ts`, `renderRoot.ts`: what
  `helpers/root-providers.tsx` and `helpers/test-renderer-context.ts` must
  provide.
- `HybridScrollView`, `HybridScrollViewContent` and `View.swift`: the native
  nesting rules that `helpers/validate-element.ts` copies. The tests encode
  the copied rules, so they can't catch a change here.
- `index.ts`: removed or renamed exports that the tests and the example use.

If the tags aren't named `vX.Y.Z`, list them with
`git -C refs/nitro-ui ls-remote --tags origin`.

## Example app

Generate the old and the new template in a temporary directory and diff
them, leaving out what the example deletes:

```bash
bunx create-nitro-ui@<old> Basic --no-install   # in old/
bunx create-nitro-ui@<new> Basic --no-install   # in new/
diff -r -x ios -x android -x .agents -x assets old/Basic new/Basic
```

- Only the NitroUI pins differ: `use-latest-nitro-ui.sh` already applied
  them. Update the `create-nitro-ui@x.y.z` line in `examples/basic/README.md`
  and stop here.
- Anything else differs: re-create the example as its README's "Re-creating
  it" says. Re-apply every deliberate change it lists, keep
  `src/components/`, its tests, the runner configs and `test/`, and update the
  `create-nitro-ui@x.y.z` line and the list of changes. The template can
  overwrite pins, so then re-run `bun scripts/check-deps.ts nitro-ui` (no
  React mismatch, SDK at the new version) and
  `NITRO_UI_VERSION=<version> ./scripts/use-latest-nitro-ui.sh` (fails on
  several React copies), then `bun install`.

## Floor check

Keep the old peer floor while the old version passes the library's tests
without compatibility code. `react` follows the same rule. Adapt the code
first, then:

- The code imports something the floor version doesn't have (such as
  `nitro-ui-renderer/testing`, new in 0.6.0): skip the test run, raise the
  floor, and name the import in the commit body.
- Otherwise run the floor version:
  1. `git add -A`, so the intended state can be restored.
  2. `NITRO_UI_VERSION=<floor> ./scripts/use-latest-nitro-ui.sh`.
  3. `bun run test` in `packages/testing-library`.
  4. `git checkout -- . && git clean -fd && bun install` (no `-x`: keep
     `node_modules`).

Outcomes:

- Passes: keep the floor. Write the evidence in the commit body ("floor 0.5.0
  still passes the library's tests").
- Fails because the code needs the new version, or because supporting both
  would need a version branch: raise the floor and the peer range.
- Fails for an unrelated reason (a flaky test): rerun once. If still unclear,
  raise the floor and say so in the report.

## Docs

- The tested version, always: the NitroUI and React bullets in `AGENTS.md`
  ("Supported versions"), `README.md` ("currently ..."),
  `website/docs/docs/start/intro.md`, `website/docs/docs/guides/faq.mdx`, and
  the `create-nitro-ui@x.y.z` line in `examples/basic/README.md`. Keep the
  statement that only the latest release is tested and supported.
- The floor, after the floor check: `website/docs/docs/start/quick-start.mdx`
  ("`nitro-ui-renderer` (0.5.0 or newer) and `react` (19.3 ..."), matching
  the peer ranges in `packages/testing-library/package.json`.
- If `render()` provides the root differently or the fakes change: "How
  NitroUI runs under test" in `AGENTS.md`.

Then search for the old version number to catch the rest.

## Commit

- `chore: update NitroUI to x.y.z` when every floor is kept.
- `feat: update NitroUI to x.y.z` when a peer range changes. The body says
  what users must change ("Apps need nitro-ui-renderer x.y.z or newer").

The body names the NitroUI changes that needed code changes, and the floor
decision with its evidence. Never use `!` or `BREAKING CHANGE`: the library
is 0.x, and a breaking marker could bump it to 1.0.0. Add the commit
attribution your environment asks for.

## Stop rules

Stop when:

- a fix needs a design decision: a change to the library's public API or
  documented behavior, such as a new NitroUI feature with no fake yet, or a
  behavior change that tests deliberately encode. Don't decide it yourself.
- a fix can't be made here, such as an upstream regression. Name the
  upstream issue to file or watch in the report.

To stop, commit the work on the branch as `chore: wip update NitroUI to
x.y.z`, with a body that says what fails and what decision is needed. Then
report.
