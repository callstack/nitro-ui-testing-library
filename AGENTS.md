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
  - `theme/PackageManagerTabs.tsx` is adapted from Rspress's component of the
    same name: it lists bun first, has no deno tab, and takes only a `command`.
  - Every page that uses `RunnerTabs` must list all three runners in the same
    order, because Rspress stores the choice as a tab index.
- The root is private. It holds the shared tooling (oxfmt, Oxlint, release-it, CI,
  `scripts/`) and the release version, and its scripts run each task across
  the packages with `bun run --filter`.

## Status

This repository is being ported, step by step, from the proof of concept at
`~/Development/OpenSource/nitro-ui-workspace/packages/nitro-ui-testing-library`.
Treat the POC as read-only reference: port code here deliberately, in small
reviewed steps, rather than copying it wholesale.

`ROADMAP.md` lists what's done, planned, blocked and left out on purpose, and
the website's Limitations page (`website/docs/docs/guides/limitations.mdx`)
lists how tests differ from a device. Update both in the same change whenever
a feature lands, a gap is found or a decision is made.

## Supported versions

- **NitroUI:** only the latest `nitro-ui-renderer` release is tested and
  supported (currently 0.7.0). NitroUI and this library are both 0.x and
  change quickly, so update the exact devDependency whenever we move to a
  newer NitroUI, and re-create `examples/basic` from the new template. The
  `peerDependencies` floor follows the floor policy below: most NitroUI
  releases need it raised, but when the old version still passes, it stays.
  Don't keep compatibility code for older NitroUI versions.
- **React:** pin the devDependency to the exact version `nitro-ui-renderer`
  depends on (currently 19.3.0). A second React copy breaks hooks. After
  changing dependencies, check that the library, the example app and
  `nitro-ui-renderer` resolve the same React (`scripts/use-latest-nitro-ui.sh`
  checks this). The website has its own React (Rspress needs a newer one),
  which is fine because it never loads NitroUI.
- **Bun:** the root `packageManager` pins the version CI and contributors
  use (1.5.0). Users' `bun test` also runs on older Bun: the Bun setup entry
  registers the JSX snapshot serializers only on Bun 1.5.0 or newer
  (`Bun.semver`), so snapshots print as raw JSON on older Bun.
- **test-renderer:** 1.3.4 or newer, for `validateElement`, which older
  versions silently ignore.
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
  (`bun run test:examples` does). Jest runs the CommonJS files without ESM
  support, so `import()` becomes `require()` there. Each runner's own API stays
  external, since the app's test setup provides it.
- Format with [oxfmt](https://oxc.rs/docs/guide/usage/formatter): `bun run format`
  (check only: `bun run format:check`). Run it before committing.
- Lint with Oxlint: `bun run lint` (apply fixes with `bun run lint --fix`). It
  builds first, because the rules use type information and the example app gets
  its types from `dist/`. `oxlint.config.ts` uses the strict `nitro-ui` preset
  of [`@callstack/oxlint-preset`](https://github.com/callstack/oxlint-preset),
  and `website/oxlint.config.ts` the `react` one.
  - Fix a report in the code. When a rule can't fit, disable it on that line
    with a reason: `// oxlint-disable-next-line <rule> -- <reason>`.
  - Comments aren't allowed, except JSDoc on the public API: what the package
    entry points in `oxlint.config.ts` (`PACKAGE_ENTRYPOINTS`) export, and the
    types it uses. Add new entry points there. Put any other information in a
    name, a type or a test, and a reason that none of them can carry in this
    file. Don't export something only to document it, and keep long reasons out
    of lint directives.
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
  matches the one `nitro-ui-renderer` depends on. A mismatch in the pinned
  versions is an error, one with NitroUI's latest release only a note, since
  the NitroUI update moves React too. Keep its `TRACKED` table in sync with
  both skills. It uses only Bun and `npm`, no packages.
- Release with `bun run release` ([release-it](https://github.com/release-it/release-it),
  `.release-it.json`): it runs `validate`, bumps the version, builds, writes
  the changelog from Conventional Commits, publishes to npm, tags and creates
  the GitHub release. Every public package in `packages/` is released with
  the same version, kept in the root `package.json`:
  `scripts/release-packages.js`, a local release-it plugin, copies it to each
  package, updates `bun.lock` and publishes them with `bun publish` (which
  replaces `workspace:` ranges with real versions). New packages need no
  release setup, but must start at the current version. Try it with
  `bun run release --dry-run`. The plugin publishes before the git commit, tag
  and GitHub release, so a failed publish leaves nothing pushed. Pre-releases
  go to the npm tag named by their identifier (`1.0.0-beta.1` to `beta`), or
  `next` when it's a number, so `latest` stays stable.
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
- The template's `App` isn't tested, because `nitro-ui-navigation` isn't
  supported yet.

## Tests

- Tests live in `src/**/__tests__/*.test.{ts,tsx}`, and every file must pass on
  all three runners.
- Use the runner globals (`test`, `expect`, `jest.fn()`, `jest.spyOn()`) rather
  than importing from `@jest/globals`, `vitest` or `bun:test`. On Vitest,
  `test/vitest-jest-compat.ts` maps `jest` to `vi`.
- Jest compiles TypeScript and JSX with Babel (`babel.config.cjs`). Vitest and
  Bun compile them natively. NitroUI packages ship TypeScript sources too, so
  each runner config compiles `nitro-ui-*` packages from `node_modules`. The
  Jest pattern allows the `.bun/` and `.pnpm/` folders of strict installs.
- `jest.config.cjs` names our `babel-jest`, since Jest's default transform uses
  its own with `@babel/core` 7, which doesn't apply our Babel 8 presets
  correctly. `babel.config.cjs` only parses decorators: NitroUI's specs put them
  on `declare class` statements, which Babel then strips.
- Each runner loads the setup entry from `src/setup/`, so the tests and the
  setup share one copy of the library. Loading it through the package exports
  would load `dist/` alongside `src/`. The example app covers the exports.
- Vitest clears mock calls before every test (`clearMocks` defaults to `true`
  in Vitest 5), Jest and Bun don't. To check something across tests, use a
  plain variable, not a `jest.fn()`.
- `bun test` has no built-in React snapshot serializers, so the Bun setup
  entry adds pretty-format's (`reactPlugins` in `helpers/format.ts`) with
  `expect.addSnapshotSerializer`, new in Bun 1.5.0. Snapshots of `toJSON()`
  then print as JSX, the same on all three runners. Bun before 1.5.0 also
  stalls on `await expect(promise).rejects` around a fake-timer
  `waitFor`/`findBy*`; the docs keep that workaround for users on old Bun.
- Fake timers also fake the clocks (`Date`, `performance.now`, and on Bun even
  references captured beforehand), so tests can't measure real elapsed time
  under fake timers. To prove something runs in fake time, make it wait longer
  than the runner's 5 second test timeout.
- Each runner prints values in matcher messages its own way (Bun leaves keys
  unquoted, Jest adds colors), so tests check only the parts we write.
- The gesture relation tests follow NitroUI's `GestureRelationsTest` on
  Android, which copies UIKit's rules. It has no long-press cases, so those
  follow NitroUI's Android recognizers.

The library must keep working under Jest and Vitest on Node, not just Bun.
Don't use Bun-only APIs (`Bun.*`, `bun:*`) in library code outside the Bun
test-runner setup.

## How NitroUI runs under test

The setup entries (`src/setup/`) let NitroUI load without a device:

- `native-globals.ts` installs a fake `NitroModulesProxy` and `nitroLayout`.
  Hybrid classes are no-op native stubs (`helpers/native-stub.ts`), except:
  the gesture recognizers, which are plain classes that keep their handlers
  (`helpers/gestures.ts`), and `Appearance` and `Keyboard`, backed by the
  simulated device (`helpers/fake-device-hybrids.ts`). Keep the fakes in sync
  with their specs in `nitro-ui-renderer/src/specs/` when raising the NitroUI
  version. These modules load before NitroUI, so they must not import it
  (types are fine), and each setup entry imports `native-globals` first. The
  fake recognizers are exported as `Fake*`, so library code can't mix them up
  with NitroUI's, but keep NitroUI's class names, which snapshots print. The
  keys of the fake class tables (`'renderer.Appearance'`) are the hybrid names
  in `nitro-ui-renderer`'s generated bindings.
- `nitro-core` reads `NitroModulesProxy` when it's imported: it throws without
  one, and warns when the proxy's version isn't its own. `nitroLayout` is only
  used for constant lookups at import, since layout never runs under test.
  `__DEV__` is set because NitroUI's bundler defines it in app builds.
- Each runner's entry mocks `nitro-ui-runtime`, which would replace console and
  timers with Hermes bindings.
- `nitro-core` and `nitro-ui-runtime` aren't our dependencies, so strict installs
  only resolve them from `nitro-ui-renderer`'s location. Load and mock them
  through `setup/nitro-packages.ts`, by resolved path, never by bare name.
- `helpers/format.ts` loads `pretty-format` with `require`: its ESM wrapper
  re-exports a CommonJS build that sets `__esModule`, and Bun's interop then
  leaves `plugins` undefined.

`render()` replaces what NitroUI's `renderRoot()` does on a device:

- It renders with test-renderer, passing `createRefValue`
  (`helpers/ref-values.ts`): `TextInput` refs get a `MockTextInputRef` that
  holds text and selection (one input is focused at a time); other host refs
  get a native view (`helpers/native-view.ts`) that keeps assigned values and
  gesture recognizers. `ScrollView` refs keep one fake
  `panGestureRecognizer`, so apps can compare it in gesture relations.
  Passing it to `setGestureRecognizers()` throws, as on a device. The
  `gestureRecognizers` prop can't be checked, since test-renderer never runs
  NitroUI's prop setters. `MockTextInputRef` behaves like the native input, so
  its methods aren't `jest.fn()` spies, and `setText()` sends no edit events.
  Members the fakes don't model fall back to no-op stubs
  (`withMockNativeFallback`), so ref code that calls them still runs.
- Host elements have the string names NitroUI registers with `registerView()`
  (`helpers/host-components.ts`). `TEXT_COMPONENT_TYPES` matches NitroUI's
  `shouldSetTextContent`.
- It wraps the tree in `RootProviders` (`helpers/root-providers.tsx`), which
  renders NitroUI's own `RootProviders` from `nitro-ui-renderer/testing`, the
  entry point NitroUI keeps for test renderers. It passes a view controller
  stand-in (`helpers/fake-view-controller.ts`) that reports the simulated
  device, and a window scene stand-in (`helpers/fake-window-scene.ts`) for
  `useWindowScene()`: an active foreground scene with no initial URLs, whose
  listeners never run. Its array properties return a new array on each read,
  like Nitro's getters, so one test can't change what the next one sees. Both are type-checked against NitroUI's
  `ViewController` and `WindowScene`, so spec changes fail the typecheck. That entry point can change between NitroUI
  minor versions, so check `nitro-ui-renderer/src/testing.ts` and
  `RootProviders.tsx` when raising the NitroUI version.
- It also passes a stand-in renderer (`helpers/test-renderer-context.ts`),
  typed as NitroUI's `RendererContextValue`. `List` uses it to portal rows into native cells and to `flushSync` them.
  `ListView` refs get a fake list (`helpers/fake-list-view.ts`) that binds a
  cell to every item in a microtask, like iOS. Each cell is a test-renderer
  portal container (`createContainer('ListCell')`) that the fake list
  attaches to the list in data order (`attachContainer`), and `List` portals
  the row into it. The fake list passes the container itself as the cell's
  content view, since `List` only hands it on to `createPortal`. It drops the
  development warning `List` prints when binding a row takes longer than a
  120 Hz frame: under test, rows render on a cold JS engine, so the timing says
  nothing about a device.
- It passes `validateElement` (`helpers/validate-element.ts`), which throws
  the device's message when an element can't go where it's rendered. A
  `ScrollView` accepts only `ScrollViewContent` children (iOS and Android), and
  a `ScrollViewContent` must be directly inside a `ScrollView` (iOS only;
  Android accepts it anywhere, but the check is the same for both).
  test-renderer calls it before it creates or updates an element, also after
  state changes, and error boundaries see the error. On iOS they don't see the
  `ScrollViewContent` one: it's thrown while applying the layout and reported
  as an uncaught native error. `validateElement` gets the element's
  type, props and parent, not its siblings, so it can't check how many
  children a view has. Like the device, it accepts an empty `ScrollView` or
  several `ScrollViewContent` children. It must have no side effects, since
  React may call it more than once.
- A portal container is a `TestInstance` in the tree, so the tree is
  `ListView > ListCell > row`, in data order, and `within(cell)` scopes
  queries to one row. `ListCell` has no props (React never changes a
  container's props), its `refValue` is `null`, and it isn't a NitroUI host
  type. The fake list keeps its own set of cell containers
  (`isCellContainer`) for the portal check.

## Queries, matchers and `waitFor`

- `act`, `matches`, `makeQueries`, `waitFor` and the matchers are adapted from
  React Native Testing Library, and `waitFor` also from DOM Testing Library.
- Queries follow React Native Testing Library v14 (`src/queries/`): `*ByText`,
  `*ByPlaceholderText` and `*ByDisplayValue`, each in `getBy`, `getAllBy`,
  `queryBy`, `queryAllBy`, `findBy` and `findAllBy` variants, built by
  `makeQueries`. `*ByRole`, `*ByLabelText`, `*ByHintText` and `*ByTestId` need
  accessibility props or a test ID, which NitroUI doesn't have yet. NitroUI
  also has no way to hide views, so there's no `includeHiddenElements` option. Its
  `Text` takes only string children, so text queries don't handle nested text.
  `findBy*` retries without printing the element tree, then adds it once on
  timeout.
- `waitFor` (`src/wait-for.ts`) is modeled on DOM Testing Library's: it polls
  with real timers, or advances fake timers inside `act()` when they're on.
  Fake timers are detected the same way on every runner (`setTimeout.clock`).
  Jest's legacy fake timers (`legacyFakeTimers: true`) aren't supported. Each
  setup entry registers its runner's timer API (`helpers/timers.ts`), so Vitest
  works without a global `jest`.
  - It advances fake timers by `interval`, not to the next timer: recursive
    timers in app code could then keep it from reaching the timeout.
  - It turns React's act environment off while it waits, since those updates
    come from timers or promises, not from the test. It flushes the last
    attempt's updates before turning it back on.
  - `flushMicroTasks()` uses the `setImmediate` captured before any test can
    install fake timers.
  - Errors keep the stack of the call in the test, captured before anything
    async happens. Changing an error's message must change its stack too,
    since Jest prints the stack (`replaceMessageAndStackHeader`).
- `getScreen()` is internal and returns `null` before the first `render()`,
  when `screen` throws. After `unmount()`, `isDetached` is set and reading
  `container` throws.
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
  the `index.ts` import finds the global one. Jest installs `afterEach` after
  `setupFiles` run, so its automatic cleanup is registered there too.
  `register()` runs once per test file, even when both a setup entry and
  `index.ts` call it.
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
  would reach (`touch-arbiter.ts`, with hit testing in `hit-test.ts`): from the `gestureRecognizers` prop, or attached
  with `setGestureRecognizers()` through a ref (`helpers/native-view.ts`
  records them). Every enabled recognizer on the element and its ancestors,
  plus each enclosing `ScrollView`'s `panGestureRecognizer`, takes part, and
  `runTouch` decides between them with UIKit's rules, which NitroUI's Android
  `TouchArbiter` copies: gestures are exclusive, a long press with no hold
  begins on touch down and taps recognize on touch up, innermost first, and
  the gesture relations (`shouldRecognizeSimultaneouslyWith`,
  `shouldRequireFailureOf`, `shouldBeRequiredToFailBy`) let two run together
  or make one wait for another to fail. Recognizers that a quick tap can't
  complete (pans, double taps, held long presses) fail when the touch ends,
  so relations can name them. A tap waiting for a double tap recognizes
  right away, not after the double-tap timeout. NitroUI's
  `GestureRelationsTest.kt` is the reference for the expected outcomes.
  Disposed ones count as
  detached, as on a device (`dispose()` detaches them). Disabled ones and ones
  whose `gestureRecognizerShouldBegin` returns `false` take no part, and
  `isUserInteractionEnabled={false}` sends the touch to the view below. It
  throws when no recognizer for the gesture exists at all, since that's almost
  always a test mistake, but does nothing when one exists and can't run.
- `runTouch` follows these rules:
  - `TouchRole` says how a recognizer takes part in one quick tap: a `press`
    begins on touch down and ends on touch up, a `tap` recognizes on touch up,
    `fails-on-up` fails when the touch ends without moving, and `fails-later`
    waits for another tap and fails after the double-tap timeout.
  - A recognizer that's ready fails while one it can't run with is active, and
    waits while one it requires to fail is undecided. It tries again whenever
    another one fails. A press still waiting when the touch ends begins and
    ends as soon as it can. Recognizers that wait for each other never begin.
  - `gestureRecognizerShouldBegin` is asked only once the arbiter lets a
    recognizer begin, and each relation once per pair in a touch, like on
    Android.
  - When one recognizes, the undecided ones that can't run with it fail, but a
    tap never fails a tap that needs more taps, like UIKit.
  - A recognizer that a handler disables, disposes or unmounts is cancelled:
    one that began gets `Cancelled`, unless its view is gone, and others fail.
  - Handlers run in order at the end of each phase, inside `act()`, with the
    state from when they were queued. Their return values are ignored, as in
    native code: passing a returned promise to `act()` would deadlock when it
    settles only after the gesture.
  - A scroll view's pan belongs to the scroll view, so it notifies nobody.
- `tap` also runs a `LongPressGestureRecognizer` with
  `minimumPressDuration = 0`, NitroUI's documented pressable pattern.
- `type` edits the `MockTextInputRef`, so each character goes through
  `onBeforeTextChange`, `onTextChanged` and `onSelectionChanged` like on a
  device. `{Backspace}` and `{Enter}` are special keys. NitroUI has no submit
  event, so `{Enter}` does nothing in a single-line input.
- `scrollTo` drags a `ListView` or `ScrollView` host to an absolute offset in
  `steps` scroll events (`helpers/scroll-events.ts` keeps the offset and the
  `onScroll` callback). A `List` accepts only the axis its `horizontal` prop
  sets. Offsets aren't clamped, since there's no layout, and every list row
  stays rendered whatever the offset. A `ScrollView` whose
  `panGestureRecognizer` is disabled or disposed, or whose
  `gestureRecognizerShouldBegin` returns `false` when the drag starts,
  doesn't scroll, as drags don't on a device. `ListView` has no such recognizer.
- `pullToRefresh` (`pull-to-refresh.ts`) scrolls a vertical `List` back to the
  top, overscrolls it to `-distance`, calls `refreshControl.onRefresh` through
  the fake list (`testOnly_emitRefresh`), then springs back to 0. Unlike
  `tap`, it does nothing on a horizontal list, and it skips the handler when
  there's no refresh control or it's already refreshing, since apps remove or
  disable the control at runtime.
- Names follow NitroUI, not RNTL: `tap`, not `press`.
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
- Not simulated yet: hardware key presses (`addOnKeyPressedListener`),
  presenting view controllers, opening URLs and scene activation state
  changes (`WindowScene`). NitroUI has no app-wide activation state.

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
