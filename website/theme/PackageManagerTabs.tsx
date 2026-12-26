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
