import { fileURLToPath } from 'node:url'

import { pluginCallstackTheme } from '@callstack/rspress-theme/plugin'
import { defineConfig } from '@rspress/core'

const title = 'NitroUI Testing Library'
const description = 'Test NitroUI apps the way users use them, without a device or simulator.'
const repo = 'https://github.com/callstack/nitro-ui-testing-library'

export default defineConfig({
  root: 'docs',
  base: '/nitro-ui-testing-library/',
  title,
  description,
  outDir: 'build',
  globalStyles: fileURLToPath(new URL('docs/styles/index.css', import.meta.url)),
  route: {
    cleanUrls: true,
  },
  llms: true,
  themeConfig: {
    enableContentAnimation: true,
    enableScrollToTop: true,
    editLink: {
      docRepoBaseUrl: `${repo}/tree/main/website/docs`,
    },
    footer: {
      message: `Copyright © ${new Date().getFullYear()} Callstack Open Source`,
    },
    socialLinks: [{ icon: 'github', mode: 'link', content: repo }],
  },
  plugins: [pluginCallstackTheme()],
})
