import { cleanup as unmountHarness } from 'nitro-ui-harness'
import { Appearance } from 'nitro-ui-renderer'

import { runCleanupQueue } from '../cleanup-queue'
import { clearRenderResult } from '../screen'

/** Unmounts the rendered element and removes the color scheme override. */
export async function cleanup() {
  clearRenderResult()
  await runCleanupQueue()
  await unmountHarness()
  Appearance.setColorScheme('auto')
}
