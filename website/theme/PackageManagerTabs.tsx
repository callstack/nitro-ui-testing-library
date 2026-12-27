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

const packageManagers: { name: string; icon: SvgWrapperProps['icon'] }[] = [
  { name: 'bun', icon: IconBun },
  { name: 'pnpm', icon: IconPnpm },
  { name: 'yarn', icon: IconYarn },
  { name: 'npm', icon: IconNpm },
]

// Ref: https://github.com/web-infra-dev/rspress/blob/06ac19e675849fde7f20b4b5afa0212b69ed677e/packages/core/src/theme/components/PackageManagerTabs/index.tsx
// Adapted from this component: bun is first, there is no deno tab, and it takes only a `command`.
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
