# AGENTS.md

Guidance for AI coding agents working in this repository.

## Purpose

`nitro-ui-testing-library` is a Testing Library for **NitroUI** apps (NitroUI is a
React-based framework for building native mobile apps, similar in spirit to React
Native). It renders components with
[test-renderer](https://github.com/mdjastrzebski/test-renderer) and supports Jest,
Vitest and Bun's test runner.

## Layout

The repo is a Bun workspace monorepo. More packages are coming.

- `packages/*`: the published packages, all released together with one
  version. Each has its own `package.json`, build, typecheck and tests.
  Folder names drop the `nitro-ui-` prefix of the npm name.
  - `packages/testing-library`: the library. Paths in the sections
    on tests and the library below (`src/`, `test/`, runner configs) are
    relative to it. The root `README.md` is its README too: its `prepack`
    script copies the root `README.md` and `LICENSE` into the package
    (gitignored there), so npm shows the same page. Edit the root files, and
    use absolute GitHub URLs for links to repo files, since relative links
    break on npm. A new package writes its own short README and copies only
    `LICENSE`.
- `examples/*`: private apps that use the built packages like an app would.
- `website`: the private documentation site, built with
  [Rspress](https://rspress.rs) and the Callstack theme
  (`@callstack/rspress-theme`). Its pages are in `website/docs/`, shaped
  like React Native Testing Library's docs: Getting started, API reference,
  Guides, Advanced Guides and a Cookbook. Each folder's `_meta.json` sets the
  sidebar order, and `_nav.json` the top navigation. It's a separate
  workspace, not part of a package, so its dependencies stay out of the
  library and `--filter './packages/*'` skips it.
- The root is private. It holds the shared tooling (oxfmt, Oxlint, release-it, CI,
  `scripts/`) and the release version, and its scripts run each task across
  the packages with `bun run --filter`.

## Status

This repository is being ported, step by step, from the proof of concept at
`~/Development/OpenSource/nitro-ui-workspace/packages/nitro-ui-testing-library`.
Treat the POC as read-only reference: port code here deliberately, in small
reviewed steps, rather than copying it wholesale.

## Supported versions

- **NitroUI:** only the latest `nitro-ui-renderer` release is tested and
  supported (currently 0.6.0). NitroUI and this library are both 0.x and
  change quickly, so update the exact devDependencies of `nitro-ui-renderer`
  and `nitro-ui-navigation` whenever we move to a newer NitroUI, and
  re-create `examples/basic` from the new template. The `peerDependencies`
  floor follows the floor policy below: most NitroUI releases need it
  raised, but when the old version still passes, it stays. Don't keep
  compatibility code for older NitroUI versions.
- **React:** pin the devDependency to the exact version `nitro-ui-renderer`
  depends on (currently 19.3.0). A second React copy breaks hooks. After
  changing dependencies, check that the library, the example app and
  `nitro-ui-renderer` resolve the same React (`scripts/use-latest-nitro-ui.sh`
  checks this). The website has its own React (Rspress needs a newer one),
  which is fine because it never loads NitroUI.
- **test-renderer:** 1.3.3 or newer, for the portal container APIs and
  `flushSync` that `List` needs.
- **Floor policy:** devDependencies always move to the version we test, and
  `bun.lock` with them. A `dependencies` or `peerDependencies` floor
  (NitroUI, React, `test-renderer`, `pretty-format`) stays where it is while
  the old version passes the library's tests with the floor version installed
  and no compatibility code, so users aren't forced to upgrade needlessly.
  Raise it when the code needs the new version (a new API or a relied-on fix)
  or when supporting both would need a version branch. The `update-nitro-ui`
  and `update-deps` skills do this check.

## Common tasks

This repo uses [Bun](https://bun.com) as its package manager, like the rest of
the NitroUI ecosystem.

Run these from the root, where they cover every package. A package's own
scripts (`build`, `typecheck`, `test`, `test:jest`, `test:vitest`,
`test:bun`) work the same from its directory.

- Install dependencies: `bun install`. The root `bunfig.toml` sets the
  isolated linker, so code can only import dependencies declared in its own
  package's `package.json`. Don't switch it to hoisted to work around a
  missing dependency: declare the dependency. The root only declares the
  shared tooling; build and test tools belong to each package.
- Typecheck: `bun run typecheck`
- Build: `bun run build` runs each package's build. The library uses
  [tsdown](https://tsdown.dev) (`tsdown.config.ts`), which writes ESM and
  CommonJS (for Jest) with type declarations to `dist/`. The package exports
  point at `dist/`, so build before running the example app
  (`bun run test:examples` does).
- Format with [oxfmt](https://oxc.rs/docs/guide/usage/formatter): `bun run format`
  (check only: `bun run format:check`). Run it before committing.
- Lint with Oxlint: `bun run lint` (apply fixes with `bun run lint --fix`).
- Run tests: `bun run test` runs Jest, then Vitest, then `bun test`. To run one
  runner, use `bun run test:jest`, `bun run test:vitest` or `bun run test:bun`.
  Plain `bun test` works only in a package's directory, where its
  `bunfig.toml` sets the preload.
- Docs: `bun run docs:dev` starts the website locally, and `bun run docs:build`
  typechecks its config and builds it to `website/build/`. The build fails on
  dead links. When you change the public API, update the matching pages in
  `website/docs/` and the root `README.md` in the same change.
- Run every check (format, lint, typecheck, tests, example app, docs build):
  `bun run validate`.
- Update NitroUI with the `update-nitro-ui` agent skill
  (`.agents/skills/update-nitro-ui/`, also `/update-nitro-ui` in Claude
  Code). It moves NitroUI, the example app's SDK and React in one validated
  commit, re-creates the example app and decides the peer floor.
- Update the other dependencies with the `update-deps` agent skill
  (`.agents/skills/update-deps/`, also `/update-deps` in Claude Code). It
  applies updates group by group on a branch, one validated commit per group.
  Both skills stop before pushing. To only see what's outdated, run
  `bun scripts/check-deps.ts [group]`: it holds the tracked packages and their
  thresholds, reports updates, packages that are listed only, and whether React
  matches the one `nitro-ui-renderer` depends on.
- Release with `bun run release` ([release-it](https://github.com/release-it/release-it),
  `.release-it.json`): it runs `validate`, bumps the version, builds, writes
  the changelog from Conventional Commits, publishes to npm, tags and creates
  the GitHub release. Every public package in `packages/` is released with
  the same version, kept in the root `package.json`:
  `scripts/release-packages.js`, a local release-it plugin, copies it to each
  package, updates `bun.lock` and publishes them with `bun publish` (which
  replaces `workspace:` ranges with real versions). New packages need no
  release setup, but must start at the current version. Try it with
  `bun run release --dry-run`.
- CI runs on GitHub Actions. The test jobs live in the reusable
  `.github/workflows/test.yml`, one job each for typecheck, `bun test`, and
  Jest and Vitest on Node 24.
  - `ci.yml` (pushes to `main` and PRs) runs formatting, lint, and the docs
    build, then the tests twice: against the NitroUI version pinned in `bun.lock`, and against
    NitroUI's latest release (`scripts/use-latest-nitro-ui.sh`).
  - `nightly.yml` runs the tests against NitroUI's latest release every night,
    so a new release is caught even when nothing is pushed.
  - `docs.yml` builds the website and publishes it to GitHub Pages on every
    push to `main`, at `https://oss.callstack.com/nitro-ui-testing-library/`.
  - To try a specific NitroUI version locally, run
    `NITRO_UI_VERSION=x.y.z ./scripts/use-latest-nitro-ui.sh`, then revert
    the `package.json` files and `bun.lock`. Add new packages that depend on
    NitroUI to the script.

## Example app

`examples/basic` is a NitroUI app from the default template (`create-nitro-ui`)
with its native projects, assets and agent skills removed, plus small components tested on all three
runners. It's a Bun workspace, so `bun install` at the root installs it, and
it uses the built library through `workspace:*` and the package's own
exports, like an app would. `bun run test:examples` builds the library, then
runs the example's typecheck and tests. CI runs them against pinned and latest
NitroUI.

- Re-create it from the template whenever the NitroUI template changes,
  usually when raising the NitroUI version. The steps and the deliberate
  changes from the template are in `examples/basic/README.md`.
- Its NitroUI packages and React must match the library's exact versions: the
  library and the app share one `nitro-ui-renderer` and one React only when
  the versions are the same. `scripts/use-latest-nitro-ui.sh` updates both.
- `src/__tests__/App.test.tsx` tests the template's `App`, a tab navigator.

## Tests

- Tests live in `src/**/__tests__/*.test.{ts,tsx}`, and every file must pass on
  all three runners.
- Use the runner globals (`test`, `expect`, `jest.fn()`, `jest.spyOn()`) rather
  than importing from `@jest/globals`, `vitest` or `bun:test`. On Vitest,
  `test/vitest-jest-compat.ts` maps `jest` to `vi`.
- Jest compiles TypeScript and JSX with Babel (`babel.config.cjs`). Vitest and
  Bun compile them natively. NitroUI packages ship TypeScript sources too, so
  each runner config compiles `nitro-ui-*` packages from `node_modules`. Jest
  also compiles `@react-navigation`, which `nitro-ui-navigation` uses and
  which ships ES modules.
- Each runner loads the setup entry from `src/setup/`, so the tests and the
  setup share one copy of the library. Loading it through the package exports
  would load `dist/` alongside `src/`. The example app covers the exports.
- Vitest clears mock calls before every test (`clearMocks` defaults to `true`
  in Vitest 5), Jest and Bun don't. To check something across tests, use a
  plain variable, not a `jest.fn()`.
- `bun test` can't format snapshots yet (no `expect.addSnapshotSerializer` in
  Bun 1.4.5), so JSX snapshots of `toJSON()` print as raw JSON on Bun. Support
  is expected in an upcoming Bun release: keep snapshot formatting pluggable and
  skip JSX-snapshot tests on Bun rather than working around it.
- Fake timers also fake the clocks (`Date`, `performance.now`, and on Bun even
  references captured beforehand), so tests can't measure real elapsed time
  under fake timers. To prove something runs in fake time, make it wait longer
  than the runner's 5 second test timeout.
- On Bun 1.4.5, `await expect(promise).rejects` around a fake-timer
  `waitFor`/`findBy*` stalls in real time while an app timer is pending. Await
  the promise and `.catch()` the error instead.

The library must keep working under Jest and Vitest on Node, not just Bun.
Don't use Bun-only APIs (`Bun.*`, `bun:*`) in library code outside the Bun
test-runner setup.

## How NitroUI runs under test

The setup entries (`src/setup/`) let NitroUI load without a device:

- `native-globals.ts` installs a fake `NitroModulesProxy` and `nitroLayout`.
  Hybrid classes are no-op native stubs (`helpers/native-stub.ts`), except:
  the gesture recognizers, which are plain classes that keep their handlers
  (`helpers/gestures.ts`), and `Appearance` and `Keyboard`, backed by the
  simulated device (`helpers/fake-device-hybrids.ts`), and
  `nitro-ui-navigation`'s hosts (`helpers/fake-navigation-hybrids.ts`, see
  "Navigation" below). Keep the fakes in sync with their specs in
  `nitro-ui-renderer/src/specs/` and `nitro-ui-navigation/src/specs/` when
  raising the NitroUI version. These modules load before NitroUI, so they must not import it.
- Each runner's entry mocks `nitro-ui-runtime`, which would replace console and
  timers with Hermes bindings.
- `nitro-core` and `nitro-ui-runtime` aren't our dependencies, so strict installs
  only resolve them from `nitro-ui-renderer`'s location. Load and mock them
  through `setup/nitro-packages.ts`, by resolved path, never by bare name.

`render()` replaces what NitroUI's `renderRoot()` does on a device:

- It renders with test-renderer, passing `createRefValue`
  (`helpers/ref-values.ts`): `TextInput` refs get a `MockTextInputRef` that
  holds text and selection (one input is focused at a time); other host refs
  get a native view (`helpers/native-view.ts`) that keeps assigned values and
  gesture recognizers.
- It wraps the tree in `RootProviders` (`helpers/root-providers.tsx`), which
  renders NitroUI's own `RootProviders` from `nitro-ui-renderer/testing`, the
  entry point NitroUI keeps for test renderers. It passes a view controller
  stand-in (`helpers/fake-view-controller.ts`) that reports the simulated
  device. It's type-checked against NitroUI's `ViewController`, so spec
  changes fail the typecheck. That entry point can change between NitroUI
  minor versions, so check `nitro-ui-renderer/src/testing.ts` and
  `RootProviders.tsx` when raising the NitroUI version.
- It also passes a stand-in renderer (`helpers/test-renderer-context.ts`),
  typed as NitroUI's `RendererContextValue`. `List` uses it to portal rows into native cells and to `flushSync` them.
  `ListView` refs get a fake list (`helpers/fake-list-view.ts`) that binds a
  cell to every item in a microtask, like iOS. Each cell is a test-renderer
  portal container (`createContainer('ListCell')`) that the fake list
  attaches to the list in data order (`attachContainer`), and `List` portals
  the row into it. The fake list passes the container itself as the cell's
  content view, since `List` only hands it on to `createPortal`.
- A portal container is a `TestInstance` in the tree, so the tree is
  `ListView > ListCell > row`, in data order, and `within(cell)` scopes
  queries to one row. `ListCell` has no props (React never changes a
  container's props), its `refValue` is `null`, and it isn't a NitroUI host
  type. The fake list keeps its own set of cell containers
  (`isCellContainer`) for the portal check.

## Navigation

`nitro-ui-navigation`'s stack and bottom-tab navigators render under test.
Library code never imports `nitro-ui-navigation`: it's an optional peer
dependency, and its fakes are picked by hybrid class name in
`getHybridClass` (`navigation.NavigationScreen`, `.NavigationStack`,
`.NavigationTabs`). The split navigator (`NavigationSplit`) isn't faked yet.

- The navigators render a `NavigationStack` or `NavigationTabs` host whose
  children are `NavigationScreen` hosts in route order. The fake hybrids live
  in the hosts' `stack`, `tabs` and `screen` props; the hosts' `refValue`s
  are the usual native view stand-ins.
- A fake screen's `viewController` is a device view controller
  (`helpers/fake-view-controller.ts`): its `getFrame()` is the window size,
  the same object while the size doesn't change, so `useViewControllerSize`
  doesn't loop, and its listeners follow `device`.
- Fake stacks and tab bars keep their pop and tab-selected listeners and
  expose them as `testOnly_emitPop` and `testOnly_emitTabSelected`.
  `attachTo` and `removeFromParent` do nothing.
- Visibility comes from the host tree (`helpers/focused-screen.ts`), not
  React Navigation's state: a screen is focused when it's the last screen of
  its stack, whatever its presentation, or the child at its tabs host's
  `selectedIndex`. A screen with no parent was removed (e.g. popped), so it
  isn't focused. An element is visible when every `NavigationScreen` it's in
  is focused.
- `toJSON()` and `toBeMounted` still see the whole tree, hidden screens
  included.
- Not simulated: native chrome (header, tab icons, sheets), `SharedElement`,
  `onAndroidBackPress` and Android back transitions. `Platform.OS` is a stub,
  so `goBack()` always does the platform-neutral pop.

## Queries, matchers and `waitFor`

- Queries follow React Native Testing Library v14 (`src/queries/`): `*ByText`,
  `*ByPlaceholderText` and `*ByDisplayValue`, each in `getBy`, `getAllBy`,
  `queryBy`, `queryAllBy`, `findBy` and `findAllBy` variants, built by
  `makeQueries`. `*ByRole`, `*ByLabelText`, `*ByHintText` and `*ByTestId` need
  accessibility props or a test ID, which NitroUI doesn't have yet.
- Queries return only elements on focused navigation screens (see
  "Navigation"), with no opt-out, so there's no `includeHiddenElements`
  option. `makeQueries` filters every variant, and a failing `getBy*` or
  `findBy*` says when a match exists on a hidden screen.
- `waitFor` (`src/wait-for.ts`) is modeled on DOM Testing Library's: it polls
  with real timers, or advances fake timers inside `act()` when they're on.
  Fake timers are detected the same way on every runner (`setTimeout.clock`).
  Jest's legacy fake timers (`legacyFakeTimers: true`) aren't supported. Each
  setup entry registers its runner's timer API (`helpers/timers.ts`), so Vitest
  works without a global `jest`.
- Matchers (`src/matchers/`, one file per matcher, shared message helpers in
  `utils.ts`) follow RNTL v14 where NitroUI allows:
  `toBeInTheViewTree`, `toBeEmptyElement`, `toContainElement`,
  `toHaveTextContent`, `toHaveDisplayValue`, `toHaveProp` and `toHaveStyle`,
  plus NitroUI's `toHaveLayout`. `toBeInTheViewTree` is RNTL's `toBeOnTheScreen`
  (jest-dom's `toBeInTheDocument`), renamed because it checks the element is
  in NitroUI's view tree, not that it's on screen; keep that name free of a
  `toBeOnTheScreen` alias. The other RNTL
  matchers need accessibility props. They use only the parts of a matcher's `this` that Jest, Vitest and
  Bun share, and write the first message line by hand, because
  `utils.matcherHint` differs between runners. `register()` adds them to
  `expect`: the Vitest and Bun setup entries pass their `expect`, and on Jest
  the `index.ts` import finds the global one.
- Matcher types: `matchers/types.ts` extends Jest's global `jest.Matchers`
  (imported by `index.ts`). `vitest-types.ts` and `bun-types.ts` extend
  `vitest` and `bun:test`, and are imported only by their setup entries, so
  each runner's types are needed only on that runner.

## `userEvent`

`userEvent` (`src/user-event/`) simulates what a user does on a device. There's
no `fireEvent`: NitroUI handlers live on gesture recognizers and native view
callbacks, not on host props, so each event follows NitroUI's native callback
path. There's
no `userEvent.setup()` either, since there's no state or option to keep.

- `tap` runs the recognizers a touch
  would reach (`dispatch-gesture.ts`, with hit testing in `hit-test.ts`): from the `gestureRecognizers` prop, or attached
  with `setGestureRecognizers()` through a ref (`helpers/native-view.ts`
  records them). The deepest accepting recognizer wins. Disposed ones count as
  detached, as on a device (`dispose()` detaches them). Disabled ones and ones
  whose `gestureRecognizerShouldBegin` returns `false` are skipped, and
  `isUserInteractionEnabled={false}` sends the touch to the view below. It
  throws when no recognizer for the gesture exists at all, since that's almost
  always a test mistake, but does nothing when one exists and can't run.
- `tap` also runs a `LongPressGestureRecognizer` with
  `minimumPressDuration = 0`, NitroUI's documented pressable pattern.
- `type` edits the `MockTextInputRef`, so each character goes through
  `onBeforeTextChange`, `onTextChanged` and `onSelectionChanged` like on a
  device. `{Backspace}` and `{Enter}` are special keys.
- `scrollTo` drags a `ListView` or `ScrollView` host to an absolute offset in
  `steps` scroll events (`helpers/scroll-events.ts` keeps the offset and the
  `onScroll` callback). A `List` accepts only the axis its `horizontal` prop
  sets. Offsets aren't clamped, since there's no layout, and every list row
  stays rendered whatever the offset.
- `pullToRefresh` (`pull-to-refresh.ts`) scrolls a vertical `List` back to the
  top, overscrolls it to `-distance`, calls `refreshControl.onRefresh` through
  the fake list (`testOnly_emitRefresh`), then springs back to 0. Unlike
  `tap`, it does nothing on a horizontal list, and it skips the handler when
  there's no refresh control or it's already refreshing, since apps remove or
  disable the control at runtime.
- Names follow NitroUI, not RNTL: `tap`, not `press`.
- `tap`, `type`, `scrollTo` and `pullToRefresh` throw when their element is
  on a navigation screen that isn't focused (`checkOnFocusedScreen` in
  `hit-test.ts`): it's almost always a stale reference kept from before
  navigating.
- `goBack` (`go-back.ts`) pops the innermost stack on the focused path with
  more than one screen, going outward past single-screen stacks, through the
  fake stack's pop listener with `1`, so `beforeRemove` still applies. It
  throws when no such stack exists, or when several stacks that can go back
  sit side by side instead of inside one another (it can't tell which one the
  user means).
- `selectTab(title, options)` (`select-tab.ts`) matches the `title` prop of
  the screens of the visible `NavigationTabs` hosts, like `*ByText`, and calls
  the fake tab bar's listener with the tab's index. It throws when no visible
  tab matches, listing the visible titles, or when several do. When matching
  tabs sit in tab bars nested in one another, the innermost tab bar wins (like
  `goBack()`'s stack), so an outer tab with the same title can't be selected;
  tab bars side by side still throw.
- No `longPress` or `pan` yet: their APIs (holding or dragging step by step,
  release velocity) need more design first. Their recognizers are still faked,
  so apps that create them render, but only `tap` runs them, and only a long
  press with no minimum hold.

## `device`

`device` (`src/device.ts`) simulates changes around the app. Its state lives in
`helpers/device-state.ts`, which the fake view controller, `Appearance` and
`Keyboard` read, so NitroUI's own hooks (`useKeyboardInset()`,
`useSafeAreaInsets()`, `useColorScheme()`) and listeners see it.

- `setKeyboardInset`, `setSafeAreaInsets`, `setColorScheme` and `setSize` run
  listeners inside `act()`, and only for values that changed.
  `render(element, { device })` sets the starting state.
- `setColorScheme` sets the system scheme. The app's
  `Appearance.setColorScheme()` override wins until it's set back to `'auto'`.
- `Keyboard.dismiss()` sets the keyboard inset to 0 and blurs the focused
  input, unless `keepFocus` is set. Focusing an input doesn't show the
  keyboard: tests set the inset explicitly.
- The defaults match a portrait iPhone 17: 402 × 874 points, safe-area insets
  of 62 at the top and 34 at the bottom, no keyboard, light. `cleanup` resets
  them after each test. A `safeAreaInsets` value replaces the default insets,
  so unset edges are 0.
- Not simulated yet: hardware key presses (`addOnKeyPressedListener`) and
  presenting view controllers.

## Conventions

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/):
  `<type>: <lowercase summary>`, e.g. `feat: add render helper`.
  Common types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `ci`.
- Keep files focused: one file per matcher, gesture or query type, with
  shared helpers in their own file. Split a file when it grows to cover more
  than one concept, not just because it's long.
- Code style matches upstream NitroUI: single quotes, no semicolons, enforced by oxfmt.
- Leave a blank line after a multiline block when another statement follows in
  the same scope. Oxlint checks this spacing.
- Put the most important code first: what a reader opens the file for (a
  query's matching logic, the matchers, `render`), then the helpers it uses,
  then wiring such as the `makeQueries(...)` call and its bindings, or the
  object that lists the matchers. Types come before any code, exported and
  private. Function declarations are hoisted, so code can call functions
  defined further down; prefer them over `const` arrow functions. Never read a
  `const` or `let` declared further down, even from inside a function: module
  state and constants go at the top, and a base class before its subclasses.

## References

Run `bun run refs:update` to clone NitroUI and test-renderer into the ignored
`refs/` directory or fast-forward existing checkouts to upstream `main`.
These optional local checkouts are read-only references. The script skips
dirty checkouts and reports any update that needs attention.
