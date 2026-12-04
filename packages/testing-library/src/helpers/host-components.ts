/**
 * Host component names used by `nitro-ui-renderer`. NitroUI registers host
 * views by string name (see `registerView()`), so these are also the `type`
 * values of `TestInstance`s.
 */
export const HOST_TEXT = 'Text'
export const HOST_TEXT_INPUT = 'TextInput'
export const HOST_SCROLL_VIEW = 'ScrollView'
export const HOST_LIST_VIEW = 'ListView'

/**
 * Not a NitroUI host type: the test renderer wraps each `List` row in it, to
 * show the native cell the row renders into on a device.
 */
export const HOST_LIST_CELL = 'ListCell'

/** Host types allowed to contain raw strings. Matches NitroUI's `shouldSetTextContent`. */
export const TEXT_COMPONENT_TYPES = [HOST_TEXT]
