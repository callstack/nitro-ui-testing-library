# nitro-ui-testing-library-device-driver

The native module that `nitro-ui-testing-library` uses on a device to send real
touches and text input to the app's own window.

- On iOS it builds touches with private UIKit API, so never ship it in an app.
  Add it only to an app that runs tests.
- On Android it dispatches `MotionEvent`s to the app's window.
- `index.d.ts` is written by hand. NitroUI generates the bindings of
  `src/NutlDriver.nitro.ts` when it builds an app.

It's private for now. See "Tests on a device" in the repo's `ROADMAP.md`.
