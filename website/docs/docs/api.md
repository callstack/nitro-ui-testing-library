# API Overview

NitroUI Testing Library consists of the following APIs:

- [`render` function](/docs/api/render): renders your components for testing.
- [`screen` object](/docs/api/screen): access the rendered UI:
  - [Queries](/docs/api/queries): find elements by their text, placeholder or display value.
  - Lifecycle methods: [`rerender`](/docs/api/screen#rerender), [`unmount`](/docs/api/screen#unmount).
  - Helpers: [`toJSON`](/docs/api/screen#tojson), [`root`](/docs/api/screen#root), [`container`](/docs/api/screen#container).
- [Matchers](/docs/api/matchers): check your assumptions about the UI.
- [User Event](/docs/api/user-event): simulate what a user does, like [`tap`](/docs/api/user-event#tap) or [`type`](/docs/api/user-event#type), through the same code paths as on a device.
- [Device](/docs/api/device): simulate changes around the app: the keyboard, safe areas, the color scheme and the window size.
- Miscellaneous:
  - [Async utilities](/docs/api/misc/async): `findBy*` queries and `waitFor`.
  - [Other helpers](/docs/api/misc/other): `within`, `act`, `cleanup`, `Env`.
