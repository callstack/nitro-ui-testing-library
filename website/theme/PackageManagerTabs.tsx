import {
  getCustomMDXComponent,
  IconBun,
  IconNpm,
  IconPnpm,
  IconYarn,
  SvgWrapper,
  type SvgWrapperProps,
  Tab,
  Tabs,
} from '@rspress/core/theme'
import { useMemo } from 'react'

/**
 * Tabs with a command for each package manager, in the order bun, pnpm, yarn, npm.
 *
 * Adapted from Rspress's `PackageManagerTabs`, which lists npm, yarn, pnpm, bun and deno.
 * Changes: the tab order, no deno tab, and only a `command` string that is prefixed with
 * the package manager's name (no `exec`, `dlx`, `additionalTabs` or per-manager commands).
 */
export function PackageManagerTabs({ command }: { command: string }) {
  const Pre = useMemo(() => getCustomMDXComponent().pre, [])

  return (
    <Tabs groupId="package.manager">
      {packageManagers.map(({ name, icon }) => (
        <Tab
          key={name}
          label={
            <div style={{ display: 'flex', alignItems: 'center', fontSize: 15 }}>
              <SvgWrapper icon={icon} />
              <span style={{ marginLeft: 6, marginBottom: 2 }}>{name}</span>
            </div>
          }
        >
          <Pre
            lang="bash"
            className="shiki css-variables"
            style={{
              backgroundColor: 'var(--shiki-background)',
              color: 'var(--shiki-foreground)',
            }}
          >
            {/* The command is highlighted by hand, like in Rspress's component. */}
            <code style={{ whiteSpace: 'pre' }}>
              <span className="line">
                <span style={{ color: 'var(--shiki-token-function)' }}>{name}</span>
                <span style={{ color: 'var(--shiki-token-string)' }}> {command}</span>
              </span>
            </code>
          </Pre>
        </Tab>
      ))}
    </Tabs>
  )
}

const packageManagers: { name: string; icon: SvgWrapperProps['icon'] }[] = [
  { name: 'bun', icon: IconBun },
  { name: 'pnpm', icon: IconPnpm },
  { name: 'yarn', icon: IconYarn },
  { name: 'npm', icon: IconNpm },
]
