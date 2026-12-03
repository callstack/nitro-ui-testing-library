import { IconBun, SvgWrapper, Tab, Tabs, type SvgWrapperProps } from '@rspress/core/theme'
import { Children, isValidElement, type ReactElement, type ReactNode } from 'react'

export type Runner = 'vitest' | 'bun' | 'jest'

type RunnerTabProps = {
  runner: Runner
  children: ReactNode
}

const runners = {
  vitest: { name: 'Vitest', icon: IconVitest },
  bun: { name: 'Bun test', icon: IconBun },
  jest: { name: 'Jest', icon: IconJest },
} satisfies Record<Runner, { name: string; icon: SvgWrapperProps['icon'] }>

/**
 * Tabs to pick the test runner, with the runner's logo like the package manager tabs.
 *
 * Every page that uses it must list all three runners in the same order, because Rspress
 * stores the choice per `groupId` as a tab index. The choice is shared by every `RunnerTabs`
 * on the site and persists in local storage.
 */
export function RunnerTabs({ children }: { children: ReactNode }) {
  const tabs = Children.toArray(children).filter(isValidElement) as ReactElement<RunnerTabProps>[]

  return (
    <Tabs groupId="runner">
      {tabs.map(({ props }) => (
        <Tab key={props.runner} label={<RunnerLabel runner={props.runner} />}>
          {props.children}
        </Tab>
      ))}
    </Tabs>
  )
}

/** One runner's content inside `RunnerTabs`. */
export function RunnerTab({ children }: RunnerTabProps) {
  return <>{children}</>
}

function RunnerLabel({ runner }: { runner: Runner }) {
  const { name, icon } = runners[runner]

  return (
    <div style={{ display: 'flex', alignItems: 'center', fontSize: 15 }}>
      <SvgWrapper icon={icon} />
      <span style={{ marginLeft: 6, marginBottom: 2 }}>{name}</span>
    </div>
  )
}

function IconVitest(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path fill="#fcc72b" d="M14.5 2 8.6 12.2h4.1L11.6 22l6.8-11h-4.2z" />
      <path fill="#6e9f18" d="M2 4h4.2L12 17.4 17.8 4H22L13.1 21.5a1.2 1.2 0 0 1-2.2 0z" />
    </svg>
  )
}

function IconJest(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g fill="#c21325">
        <path d="M8 2h9.5l-1.1 4.4H8z" />
        <circle cx="7.3" cy="15.7" r="2.2" />
        <circle cx="12" cy="15.7" r="2.2" />
        <circle cx="16.7" cy="15.7" r="2.2" />
        <path d="M11.2 6.4h2.9L12.6 13h-2.9z" />
        <path d="M5.2 21.4c2-.7 4.4-.4 6.8.4 2.4.8 4.8 1.1 6.8.4-1.9 1.4-4.6 1.4-6.8.6-2.2-.8-4.6-1-6.8-.4z" />
      </g>
    </svg>
  )
}
