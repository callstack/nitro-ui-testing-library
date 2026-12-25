import { Component, type ReactNode, type RefObject } from 'react'
import type { JsonElement, TestInstance } from 'test-renderer'

import { HOST_LIST_CELL, HOST_LIST_VIEW, HOST_TEXT } from '../helpers/host-components'

type Props = Record<string, unknown>
type Child = MountedInstance | string
type QueryOptions = Parameters<TestInstance['queryAll']>[1]

type Fiber = {
  tag: number
  type: unknown
  memoizedProps: Props | null
  memoizedState: unknown
  stateNode: any
  return: Fiber | null
  child: Fiber | null
  sibling: Fiber | null
}

const HOST_ROOT = 3
const HOST_PORTAL = 4
const HOST_COMPONENT = 5
const OFFSCREEN = 22

/** Wraps the rendered element, so `MountedTree` can find its React fibers. */
export class MountedTreeRoot extends Component<{ children: ReactNode }> {
  declare readonly _reactInternals: Fiber

  override render() {
    return this.props.children
  }
}

/**
 * The native views React has mounted, with test-renderer's `TestInstance`
 * API, so queries and matchers work as they do in the simulation. An instance
 * stays the same as long as its native view does.
 */
export class MountedTree {
  readonly container: TestInstance
  private readonly root = new MountedInstance(this)
  private readonly instances = new WeakMap<object, MountedInstance>()
  private attached = new Set<MountedInstance>()
  private isReading = false

  constructor(private readonly treeRoot: RefObject<MountedTreeRoot | null>) {
    this.container = this.root as unknown as TestInstance
  }

  /** Reads what React has committed now. */
  sync() {
    if (this.isReading) return
    const previous = this.attached
    this.attached = new Set()
    this.root.current = { ...this.root.current, children: [] }
    const fiber = findCurrentFiber(this.treeRoot.current)
    if (fiber) this.visitChildren(fiber, this.root)
    for (const instance of previous) {
      if (!this.attached.has(instance)) instance.current = { ...instance.current, parent: null }
    }
  }

  /** Runs `read` on one version of the tree, instead of syncing on every access. */
  readOnce<T>(read: () => T): T {
    this.sync()
    const wasReading = this.isReading
    this.isReading = true
    try {
      return read()
    } finally {
      this.isReading = wasReading
    }
  }

  private visitChildren(parentFiber: Fiber, parent: MountedInstance) {
    const rowIndexes = new Map<Child, number>()
    let list: MountedInstance | undefined

    const visit = (first: Fiber | null) => {
      for (let fiber = first; fiber; fiber = fiber.sibling) {
        if (fiber.tag === HOST_COMPONENT) {
          const instance = this.attachHost(fiber, parent)
          if (instance.type === HOST_LIST_VIEW) list = instance
        } else if (fiber.tag === HOST_PORTAL && list) {
          // `List` renders its rows as portals next to the list, in the order
          // the native cells were created.
          const cell = this.attach(fiber.stateNode.containerInfo.rootView, HOST_LIST_CELL, {}, list)
          rowIndexes.set(cell, Number(fiber.child?.memoizedProps?.index ?? 0))
          this.visitChildren(fiber, cell)
          list.current.children.sort((a, b) => rowIndexes.get(a)! - rowIndexes.get(b)!)
        } else if (fiber.tag !== OFFSCREEN || fiber.memoizedState === null) {
          visit(fiber.child)
        }
      }
    }

    visit(parentFiber.child)
  }

  private attachHost(fiber: Fiber, parent: MountedInstance): MountedInstance {
    const { children, ...props } = fiber.memoizedProps ?? {}
    const instance = this.attach(fiber.stateNode, String(fiber.type), props, parent)
    instance.current.refValue = fiber.stateNode
    if (fiber.type === HOST_TEXT) instance.current.children = getTextChildren(children)
    else this.visitChildren(fiber, instance)
    return instance
  }

  private attach(
    nativeView: object,
    type: string,
    props: Props,
    parent: MountedInstance,
  ): MountedInstance {
    const instance = this.instances.get(nativeView) ?? new MountedInstance(this)
    this.instances.set(nativeView, instance)
    instance.current = { type, props, parent, children: [], refValue: null }
    parent.current.children.push(instance)
    this.attached.add(instance)
    return instance
  }
}

type InstanceState = {
  type: string
  props: Props
  parent: MountedInstance | null
  children: Child[]
  refValue: unknown
}

class MountedInstance {
  current: InstanceState = { type: '', props: {}, parent: null, children: [], refValue: null }

  constructor(private readonly tree: MountedTree) {}

  get type() {
    return this.current.type
  }

  get refValue() {
    return this.current.refValue
  }

  get props() {
    this.tree.sync()
    return this.current.props
  }

  get parent() {
    this.tree.sync()
    return this.current.parent
  }

  get children() {
    this.tree.sync()
    return this.current.children
  }

  queryAll(predicate: (instance: TestInstance) => boolean, options?: QueryOptions) {
    return this.tree.readOnce(() => this.collect(predicate, options))
  }

  toJSON(): JsonElement {
    return this.tree.readOnce(() => ({
      $$typeof: Symbol.for('react.test.json'),
      type: this.type,
      props: this.props,
      children: this.children.map((child) => (typeof child === 'string' ? child : child.toJSON())),
    }))
  }

  private collect(
    predicate: (instance: TestInstance) => boolean,
    options: QueryOptions,
  ): MountedInstance[] {
    const descendants = this.children.flatMap((child) =>
      typeof child === 'string' ? [] : child.collect(predicate, { ...options, includeSelf: true }),
    )
    const isShadowed = options?.matchDeepestOnly && descendants.length > 0
    const isMatch =
      options?.includeSelf && !isShadowed && predicate(this as unknown as TestInstance)
    return isMatch ? [this, ...descendants] : descendants
  }
}

function getTextChildren(children: unknown): string[] {
  return [children]
    .flat(Infinity)
    .filter((child) => child != null && typeof child !== 'boolean' && child !== '')
    .map(String)
}

/** React keeps two fibers per component. This finds the committed one. */
function findCurrentFiber(component: MountedTreeRoot | null): Fiber | undefined {
  let top = component?._reactInternals
  while (top?.return) top = top.return
  if (top?.tag !== HOST_ROOT) return undefined

  const find = (first: Fiber | null): Fiber | undefined => {
    for (let fiber = first; fiber; fiber = fiber.sibling) {
      if (fiber.stateNode === component) return fiber
      const found = find(fiber.child)
      if (found) return found
    }

    return undefined
  }

  return find(top.stateNode.current.child)
}
