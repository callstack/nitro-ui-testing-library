# Device example

A NitroUI app that runs tests on an iOS simulator or Android emulator, with
real native views, layout and touches.

- `src/__tests__/shared.harness.tsx` runs the tests of `examples/basic`,
  unchanged. The snapshot tests and `Composer` (a simulated keyboard and insets)
  are left out.
- The other files check what differs on a device: queries, matchers, touches,
  typing, layout, lists and scrolling.

Start a simulator or emulator, build the library at the repo root, and run the
tests here:

```bash
bun run build        # at the repo root
bun run test:ios     # or test:android
```

The first run builds the native app, which takes several minutes.

## Re-creating it

`ios/` and `android/` come from the default template. When raising the NitroUI
version, run `bunx create-nitro-ui@<version> NutlDevice --no-install` outside
the repo, and replace both folders.
