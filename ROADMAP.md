# Roadmap

What `nitro-ui-testing-library` supports, what's next and what's left out on
purpose. Update it in the same change whenever a feature lands, a gap is found
or a decision is made.

Status as of 2026-12-22, with NitroUI 0.7.0 and Bun 1.5.0.

The goal is rough parity with
[React Native Testing Library](https://oss.callstack.com/react-native-testing-library/)
(RNTL) v14, plus support for what NitroUI apps actually use. For how tests
differ from a device today, from a user's point of view, see
[Limitations](https://oss.callstack.com/nitro-ui-testing-library/docs/guides/limitations).

Statuses:

- ✅ **Done**: implemented and tested on Jest, Vitest and Bun.
- 🟡 **Planned**: ready to build, no open design questions.
- 🔧 **Needs design**: wanted, but the API needs working out first.
- ⛔ **Blocked**: needs something upstream that doesn't exist yet.
- ❓ **Open question**: undecided whether to ship it.
- ➖ **Not planned**: left out on purpose. See [Decisions](#decisions).

An item is done when it passes on all three runners, and its API page, the
[Limitations](https://oss.callstack.com/nitro-ui-testing-library/docs/guides/limitations)
page and this file are updated.

## Priorities

In order. Each links to its entry below.

1. [`nitro-ui-navigation`](#nitro-ui-navigation): every template app uses
   it, and the template's `App` can't be tested today.
2. [Debugging output](#debugging-output): `screen.debug()` and the rendered
   tree in query errors. Cheap, and it helps every failing test.
3. [`renderHook`](#renderhook): many NitroUI hooks need the root providers
   that `render` already sets up.
4. [Deep links](#deep-links): apps that handle links read them from
   `useWindowScene()` directly, and can't test that today. Most useful once
   navigation works.
5. [Long press](#long-press-with-a-hold) and [pan](#pan): both recognizers
   are faked, but nothing runs them.
6. [`ImageLoader`](#imageloader): loading and error states can't be tested.

## Setup and environment

| Item                                                        | Status | Notes                                           |
| ----------------------------------------------------------- | ------ | ----------------------------------------------- |
| Jest, Vitest and Bun setup entries                          | ✅     |                                                 |
| ESM and CommonJS builds                                     | ✅     |                                                 |
| Automatic `cleanup` after each test                         | ✅     | Also resets `device`                            |
| Matchers registered on `expect`                             | ✅     | Typed for each runner                           |
| NitroUI native globals (`NitroModulesProxy`, `nitroLayout`) | ✅     | Fakes and no-op native stubs                    |
| `nitro-ui-runtime` mock                                     | ✅     | Keeps the runner's console and timers           |
| JSX snapshot formatting on Bun                              | ✅     | Needs Bun 1.5.0 or newer; older Bun prints JSON |
| [`configure` / `resetToDefaults`](#configure)               | 🟡     |                                                 |

### `configure`

- **Sketch:** `configure({ asyncUtilTimeout: 2000 })`, and `resetToDefaults()`.
- **Needs:** a module-level config read by `waitFor` and `findBy*`, and later
  by `debug`. Like RNTL's, `cleanup` doesn't reset it.

## Rendering

| Item                                                  | Status | Notes                                                |
| ----------------------------------------------------- | ------ | ---------------------------------------------------- |
| `render` (async), `wrapper`, `rerender`               | ✅     |                                                      |
| `render` option `device`                              | ✅     | Starting keyboard, insets, color scheme and size     |
| `unmount`, `toJSON`, `container`, `root`              | ✅     |                                                      |
| `screen`, `within`, `act`, `cleanup`                  | ✅     |                                                      |
| Root providers                                        | ✅     | Renderer, view controller and window scene stand-ins |
| `ScrollView` nesting check                            | ✅     | Also after state changes                             |
| [Other native child rules](#other-native-child-rules) | 🟡     |                                                      |
| [Debugging output](#debugging-output)                 | 🟡     |                                                      |
| [`renderHook`](#renderhook)                           | 🟡     |                                                      |
| `render` option `createNodeMock`                      | ➖     | Replaced by NitroUI ref values                       |

### Other native child rules

On iOS, NitroUI's native views also reject children they don't support
(`AllowedChildrenType` in `View.swift`): `ListView`, `TextInput`, `ImageView`
and `Label` take none.

- **Needs:** check which of those React can actually produce (NitroUI's own
  components may never pass children to them), then add the ones that can to
  `helpers/validate-element.ts`, with the device's message.
- **Also:** `validateElement` gets props too, so it could check that `Text`
  has only string children, and that a `ScrollView`'s `panGestureRecognizer`
  isn't in another view's `gestureRecognizers` prop.

### Debugging output

- **Sketch:** `screen.debug()`, `screen.debug({ message: 'after tap' })`, and
  `getByText('Save')` failing with the rendered tree after the message.
- **Needs:** the formatter in `helpers/format.ts`, already used for snapshots.
  Cap the output length, like RNTL, so huge trees don't flood the log.

### `renderHook`

- **Sketch:** `const { result, rerender } = await renderHook(() => useCounter(), { wrapper })`.
- **Needs:** a component that renders the hook inside `render()`, so it gets
  `RootProviders` and `device` like any component.

## Refs

| Item                                    | Status | Notes                                                                |
| --------------------------------------- | ------ | -------------------------------------------------------------------- |
| `TextInput` ref (`MockTextInputRef`)    | ✅     | Holds text and selection; one input is focused at a time             |
| Host view refs (native view)            | ✅     | Keeps assigned values and gesture recognizers                        |
| `setGestureRecognizers()` through a ref | ✅     |                                                                      |
| `ScrollView` `panGestureRecognizer`     | ✅     | One per view; can't be attached elsewhere; disabling stops scrolling |

## Queries

Every query comes in six variants: `getBy`, `getAllBy`, `queryBy`,
`queryAllBy`, `findBy` and `findAllBy`.

| Item                                | Status | Notes                                            |
| ----------------------------------- | ------ | ------------------------------------------------ |
| `*ByText`                           | ✅     |                                                  |
| `*ByPlaceholderText`                | ✅     |                                                  |
| `*ByDisplayValue`                   | ✅     |                                                  |
| `*ByRole`                           | ⛔     | Needs accessibility roles: margelo/nitro-ui#864  |
| `*ByLabelText`                      | ⛔     | Needs accessibility labels: margelo/nitro-ui#861 |
| `*ByHintText`                       | ⛔     | Needs accessibility hints: margelo/nitro-ui#862  |
| `*ByTestId`                         | ⛔     | Needs a `testID` prop: margelo/nitro-ui#939      |
| Option `includeHiddenElements`      | ⛔     | Needs a way to hide views: margelo/nitro-ui#866  |
| [Host type query](#host-type-query) | ❓     |                                                  |

### Host type query

The proof of concept had `*ByHostType('View')`. It's the only way to find an
element with no text until `testID` lands, but tests that use it break when a
component's host structure changes. Ship it as `UNSAFE_*ByType`, like RNTL, or
wait for `testID`?

## Async utilities

| Item                        | Status | Notes                                         |
| --------------------------- | ------ | --------------------------------------------- |
| `waitFor`                   | ✅     | Real timers, or fake timers advanced in `act` |
| `findBy*`                   | ✅     |                                               |
| `waitForElementToBeRemoved` | 🟡     | Same semantics as RNTL                        |
| Jest legacy fake timers     | ➖     |                                               |

## Matchers

| Item                                            | Status | Notes                                            |
| ----------------------------------------------- | ------ | ------------------------------------------------ |
| `toBeInTheViewTree`                             | ✅     | RNTL's `toBeOnTheScreen`                         |
| `toBeEmptyElement`, `toContainElement`          | ✅     |                                                  |
| `toHaveTextContent`, `toHaveDisplayValue`       | ✅     |                                                  |
| `toHaveProp`, `toHaveStyle`, `toHaveLayout`     | ✅     | `toHaveLayout` checks the prop, not a frame      |
| `toBeVisible`                                   | ⛔     | Needs a way to hide views: margelo/nitro-ui#866  |
| `toBeDisabled`, `toBeEnabled`                   | ⛔     | Needs accessibility state: margelo/nitro-ui#865  |
| `toBeChecked`, `toBePartiallyChecked`           | ⛔     | Needs accessibility state: margelo/nitro-ui#865  |
| `toBeSelected`, `toBeExpanded`, `toBeCollapsed` | ⛔     | Needs accessibility state: margelo/nitro-ui#865  |
| `toBeBusy`                                      | ⛔     | Needs accessibility state: margelo/nitro-ui#865  |
| `toHaveAccessibleName`                          | ⛔     | Needs accessibility labels: margelo/nitro-ui#861 |
| `toHaveAccessibilityValue`                      | ⛔     | Needs accessibility values: margelo/nitro-ui#872 |
| `toBeOnTheScreen`                               | ➖     | Use `toBeInTheViewTree`                          |

## `userEvent`

| Item                                              | Status | Notes                                      |
| ------------------------------------------------- | ------ | ------------------------------------------ |
| `tap`                                             | ✅     | Includes a long press with no minimum hold |
| `type` with `{Backspace}` and `{Enter}`           | ✅     |                                            |
| `scrollTo`                                        | ✅     | `List` and `ScrollView`                    |
| `pullToRefresh`                                   | ✅     | Vertical `List` with a refresh control     |
| [`clear` and `paste`](#clear-and-paste)           | 🟡     |                                            |
| [More `type` keys](#more-type-keys)               | 🟡     |                                            |
| [Long press with a hold](#long-press-with-a-hold) | 🔧     |                                            |
| [Pan](#pan)                                       | 🔧     |                                            |
| [Gesture relations](#gesture-relations)           | ✅     | `tap` follows them; pan doesn't exist yet  |
| [Hardware key presses](#hardware-key-presses)     | 🔧     |                                            |
| `userEvent.setup()`                               | ➖     |                                            |
| `press`                                           | ➖     | Use `tap`                                  |
| [`fireEvent`](#fireevent)                         | ❓     |                                            |

### `clear` and `paste`

- **Sketch:** `await userEvent.clear(input)`, `await userEvent.paste(input, 'text')`.
- **Needs:** `clear` selects all, then deletes, through the same edit path as
  `type`. `paste` sends one edit with the whole text, so `onBeforeTextChange`
  sees one change, not one per character.

### More `type` keys

- **Sketch:** `{ArrowLeft}`, `{ArrowRight}`, `{SelectAll}`, `{Delete}`.
- **Needs:** selection movement in `MockTextInputRef`, with
  `onSelectionChanged` for each move.

### Long press with a hold

- **Sketch:** `await userEvent.longPress(el, { duration: 600 })`.
- **Needs:** run `LongPressGestureRecognizer` through its states (Began, then
  Ended) after `minimumPressDuration`, through `collectTouch` and `runTouch`
  (`touch-arbiter.ts`), which already resolve relations for a held touch's
  phases.
- **Open:** wait in real time, or advance fake timers like `waitFor`? Should a
  hold shorter than `minimumPressDuration` fall through to a tap?

### Pan

- **Sketch:** `await userEvent.pan(el, { by: { x: 0, y: 200 }, steps: 5 })`.
- **Needs:** recognizer states Began, Changed (per step) and Ended, with
  `translation()` and `velocity()` on `FakePanGestureRecognizer` reporting the
  simulated finger.
- **Open:** how to set the release velocity. Whether a pan inside a
  `ScrollView` scrolls it. [Gesture relations](#gesture-relations) decide
  that: `runTouch` would need a moving phase where the scroll view's pan can
  begin.

### Gesture relations

Apps can set `shouldRecognizeSimultaneouslyWith`, `shouldRequireFailureOf` and
`shouldBeRequiredToFailBy` on recognizers, often comparing `other` with a
`ScrollView`'s `panGestureRecognizer`. `tap` follows them (`touch-arbiter.ts`),
with UIKit's rules as NitroUI's Android `TouchArbiter` copies them, and its
expected outcomes come from NitroUI's `GestureRelationsTest.kt`.

- **Left:** a single tap waiting for a double tap runs without the double-tap
  timeout. Relations that only matter while the finger moves wait for
  [pan](#pan).

### Hardware key presses

- **Sketch:** `await userEvent.keyPress('Enter', { shift: true })`.
- **Needs:** a fake for `addOnKeyPressedListener`, with modifiers.
- **Open:** `userEvent` (a user action) or `device` (around the app)?

### `fireEvent`

Left out: NitroUI handlers live on gesture recognizers and native refs, not on
host props, so a prop-based `fireEvent` would skip the code paths a device
runs. Revisit if `userEvent` can't reach something users need.

## `device`

| Item                                              | Status | Notes                          |
| ------------------------------------------------- | ------ | ------------------------------ |
| `setKeyboardInset`, `setSafeAreaInsets`           | ✅     |                                |
| `setColorScheme`, `setSize`                       | ✅     |                                |
| `Keyboard.dismiss()`, `Appearance` override       | ✅     | Backed by the simulated device |
| [Deep links](#deep-links)                         | 🟡     |                                |
| [`Screen`](#screen)                               | 🟡     |                                |
| [Scene activation state](#scene-activation-state) | 🔧     |                                |
| [System back gesture](#system-back-gesture)       | 🔧     | Needed for navigation          |

### Deep links

Today `useWindowScene()` returns an active foreground scene with no initial
URLs, and its `addOnOpenURLListener` listeners never run.

- **Sketch:** `await render(<App />, { device: { initialURLs: ['app://item/1'] } })`
  for a cold start, and `await device.openURL('app://item/2')` for a link that
  arrives while the app runs.
- **Needs:** keep the URLs in `helpers/device-state.ts`, read them in
  `fake-window-scene.ts`, run the listeners inside `act()`, and reset in
  `cleanup`.

### `Screen`

- **Needs:** back `Screen.size`, `displayScale` and `brightness` with the
  simulated device, so code that reads them gets numbers, not native stubs.
  `size` should follow `device.setSize`.

### Scene activation state

The window scene is always `'foreground-active'`, and its
`addOnActivationStateChangedListener` listeners never run. NitroUI 0.7.0
exposes activation state only per scene, not app-wide.

- **Sketch:** `await device.setActivationState('background')`.
- **Open:** worth it now? Apps use it to pause work or refresh on return, but
  those handlers are thin and seldom unit tested. Wait for a user to ask.

### System back gesture

- **Needs:** navigation support first. Then a `device.goBack()` or
  `userEvent` gesture that triggers the navigator's back handling.

## Tests on a device

Experimental: the same tests run on an iOS simulator or Android emulator with
`nitro-ui-harness`. See
[Testing on Devices](https://oss.callstack.com/nitro-ui-testing-library/docs/guides/testing-on-devices).

| Item                                                      | Status | Notes                                                  |
| --------------------------------------------------------- | ------ | ------------------------------------------------------ |
| `render`, `screen`, `within`, `waitFor`, `act`, `cleanup` | ✅     | Real views, read from React's fibers                   |
| `Env.runner`                                              | ✅     | Runs a step or test in only one place                  |
| All queries and matchers                                  | ✅     | The same code as in the simulation                     |
| `tap`, `type`                                             | ✅     | Real touches and text input, through the device driver |
| `device.setColorScheme`                                   | ✅     | The app's override, not the system scheme              |
| [Publish the device driver](#publish-the-device-driver)   | ❓     |                                                        |
| `scrollTo`, `pullToRefresh`                               | 🔧     | Needs a drag that ends at an exact offset              |
| `device.setKeyboardInset`, `setSafeAreaInsets`, `setSize` | ➖     | A device decides these itself                          |
| Snapshots, module mocks and fake timers                   | ⛔     | `nitro-ui-harness` has none                            |
| A public API for mounted views and custom matchers        | ⛔     | Replaces reading fibers and patching `Assertion`       |

### Publish the device driver

`packages/device-driver` sends touches and text. It's private, so device tests
work only in this repo, and releases leave the device entries out of the npm
package. On iOS it uses private UIKit API.

- **Direction:** wait for touch and text input in `nitro-ui-harness`, then
  remove the driver. Publishing it would make this library responsible for
  native input on every OS release.

## NitroUI components and modules

| Item                                          | Status | Notes                                                      |
| --------------------------------------------- | ------ | ---------------------------------------------------------- |
| `View`, `Text`, `TextInput`, `ScrollView`     | ✅     |                                                            |
| `List`                                        | ✅     | Every row rendered, in `ListCell` portals                  |
| `TapGestureRecognizer`                        | ✅     |                                                            |
| [`nitro-ui-navigation`](#nitro-ui-navigation) | 🔧     |                                                            |
| [`ImageLoader`](#imageloader)                 | 🟡     |                                                            |
| `nitro-ui-glass`                              | 🟡     | Check `LiquidGlassView` renders; add it to the example app |
| [`Animator`](#animator)                       | 🔧     |                                                            |
| `ViewController.present` / `dismiss`          | 🔧     | Stubbed; nothing is presented                              |
| [`nitro-networking`](#nitro-networking)       | 🔧     |                                                            |
| Computed layout                               | ⛔     | Needs a JS or WASM build of NitroUI's layout engine        |

### `nitro-ui-navigation`

- **Needs:** fakes for the native navigation hybrids, and a way for queries to
  see only the screens a navigator shows: a stack keeps every route mounted,
  and tabs keep visited tabs mounted. [`SPEC.md`](SPEC.md) proposes a
  `focused` prop on screen hosts upstream, so the library doesn't have to
  guess from rendering details.
- **Open:** does it belong in this package or its own? Which navigation
  actions need `userEvent` or `device` helpers (back gesture, tab taps)?

### `ImageLoader`

- **Sketch:** a way to resolve or reject a load from the test, for example
  `await device.resolveImages()` or a per-loader handle.
- **Needs:** a fake `ImageLoader` that keeps pending loads instead of a stub.

### `Animator`

Today it's a no-op stub: animations don't run.

- **Open:** finish at once, or run on (fake) timers so tests can check
  intermediate states?

### `nitro-networking`

- **Open:** document mocking `Networking` and `WebSocket` with the runner's
  mocks, or ship a programmable fake? Same package or its own?

## Docs and tooling

| Item                         | Status | Notes                                                 |
| ---------------------------- | ------ | ----------------------------------------------------- |
| Documentation site           | ✅     |                                                       |
| Limitations page             | ✅     |                                                       |
| Migrating from RNTL guide    | 🟡     | `tap` vs `press`, `toBeInTheViewTree`, no `fireEvent` |
| Upstream issues for ⛔ items | 🟡     | Check each is filed and linked from this file         |
| ESLint plugin                | ❓     |                                                       |

## Upstream blockers

| Blocker                                               | Unlocks                                                    |
| ----------------------------------------------------- | ---------------------------------------------------------- |
| margelo/nitro-ui#864: accessibility roles             | `*ByRole`                                                  |
| margelo/nitro-ui#861: accessibility labels            | `*ByLabelText`, `toHaveAccessibleName`                     |
| margelo/nitro-ui#862: accessibility hints             | `*ByHintText`                                              |
| margelo/nitro-ui#939: `testID`                        | `*ByTestId`                                                |
| margelo/nitro-ui#865: accessibility state             | `toBeDisabled`, `toBeChecked` and the other state matchers |
| margelo/nitro-ui#866: hiding views                    | `includeHiddenElements`, `toBeVisible`                     |
| margelo/nitro-ui#872: accessibility values            | `toHaveAccessibilityValue`                                 |
| Touch and text input in `nitro-ui-harness`            | Device tests without our own native driver                 |
| `expect.extend()` in `nitro-ui-harness`               | Device matchers without patching `Assertion`               |
| A mounted view tree API in `nitro-ui-renderer`        | Device queries without reading React's fibers              |
| Layout engine in JS or WASM                           | Computed layout and frames                                 |
| `focused` prop on screen hosts ([`SPEC.md`](SPEC.md)) | Reliable queries with `nitro-ui-navigation`                |

## Decisions

Left out on purpose, so the same questions don't come back:

- **No `fireEvent`** for now. See [`fireEvent`](#fireevent).
- **`tap`, not `press`.** Names follow NitroUI, not RNTL.
- **No `userEvent.setup()`.** There's no state or option to keep.
- **`toBeInTheViewTree`, with no `toBeOnTheScreen` alias.** It checks that the
  element is in NitroUI's view tree, not that it's on screen.
- **No Jest legacy fake timers.** Only modern fake timers are supported.
- **No `createNodeMock`.** Refs get NitroUI ref values instead.
- **Only the latest NitroUI release.** Both projects are 0.x and change
  quickly, so there's no compatibility code for older NitroUI.

## Open questions

- Should `fireEvent` stay out for good, or come back as an escape hatch?
- Ship the host type query, or wait for `testID`?
- Do navigation and networking fakes belong in this package or in their own?
- How far should `device` grow (back gesture, hardware keys, activation state,
  deep links), and which of those belong in `userEvent`?
