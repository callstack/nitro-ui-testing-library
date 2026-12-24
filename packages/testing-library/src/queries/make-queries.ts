import type { TestInstance } from 'test-renderer'

import { ErrorWithStack } from '../helpers/errors'
import { formatJson } from '../helpers/format'
import { getRenderResult } from '../screen'
import { waitForWithStack, type WaitForOptions } from '../wait-for'

export type GetByQuery<Arg, Options> = (arg: Arg, options?: Options) => TestInstance
export type GetAllByQuery<Arg, Options> = (arg: Arg, options?: Options) => TestInstance[]
export type QueryByQuery<Arg, Options> = (arg: Arg, options?: Options) => TestInstance | null
export type QueryAllByQuery<Arg, Options> = (arg: Arg, options?: Options) => TestInstance[]
export type FindByQuery<Arg, Options> = (
  arg: Arg,
  options?: Options,
  waitForOptions?: WaitForOptions,
) => Promise<TestInstance>
export type FindAllByQuery<Arg, Options> = (
  arg: Arg,
  options?: Options,
  waitForOptions?: WaitForOptions,
) => Promise<TestInstance[]>

type Bind<Query> = (container: TestInstance) => Query

export type UnboundQueries<Arg, Options> = {
  getBy: Bind<GetByQuery<Arg, Options>>
  getAllBy: Bind<GetAllByQuery<Arg, Options>>
  queryBy: Bind<QueryByQuery<Arg, Options>>
  queryAllBy: Bind<QueryAllByQuery<Arg, Options>>
  findBy: Bind<FindByQuery<Arg, Options>>
  findAllBy: Bind<FindAllByQuery<Arg, Options>>
}

/**
 * Builds every query variant from one `queryAll` implementation, in the spirit
 * of Testing Library's `buildQueries`. `findBy*` retries without printing the
 * element tree, then appends it once on timeout.
 */
export function makeQueries<Arg, Options>(
  queryAllBy: Bind<QueryAllByQuery<Arg, Options>>,
  getMissingError: (arg: Arg) => string,
  getMultipleError: (arg: Arg) => string,
): UnboundQueries<Arg, Options> {
  const getAllBy = (
    container: TestInstance,
    { printElementTree = true } = {},
  ): GetAllByQuery<Arg, Options> =>
    function getAllFn(arg, options) {
      const results = queryAllBy(container)(arg, options)
      if (results.length === 0) {
        const message = getMissingError(arg)
        throw new ErrorWithStack(printElementTree ? withRenderedTree(message) : message, getAllFn)
      }

      return results
    }

  const queryBy = (container: TestInstance): QueryByQuery<Arg, Options> =>
    function queryFn(arg, options) {
      const results = queryAllBy(container)(arg, options)
      if (results.length > 1) {
        throw new ErrorWithStack(withRenderedTree(getMultipleError(arg)), queryFn)
      }

      return results[0] ?? null
    }

  const getBy = (
    container: TestInstance,
    { printElementTree = true } = {},
  ): GetByQuery<Arg, Options> =>
    function getFn(arg, options) {
      const results = queryAllBy(container)(arg, options)
      if (results.length > 1) throw new ErrorWithStack(getMultipleError(arg), getFn)
      const [result] = results
      if (result === undefined) {
        const message = getMissingError(arg)
        throw new ErrorWithStack(printElementTree ? withRenderedTree(message) : message, getFn)
      }

      return result
    }

  const findAllBy = (container: TestInstance): FindAllByQuery<Arg, Options> =>
    function findAllFn(arg, options, { onTimeout = appendElementTree, ...waitForOptions } = {}) {
      const stackTraceError = new ErrorWithStack('STACK_TRACE_ERROR', findAllFn)
      return waitForWithStack(
        () => getAllBy(container, { printElementTree: false })(arg, options),
        { ...waitForOptions, onTimeout, stackTraceError },
      )
    }

  const findBy = (container: TestInstance): FindByQuery<Arg, Options> =>
    function findFn(arg, options, { onTimeout = appendElementTree, ...waitForOptions } = {}) {
      const stackTraceError = new ErrorWithStack('STACK_TRACE_ERROR', findFn)
      return waitForWithStack(() => getBy(container, { printElementTree: false })(arg, options), {
        ...waitForOptions,
        onTimeout,
        stackTraceError,
      })
    }

  return { getBy, getAllBy, queryBy, queryAllBy, findBy, findAllBy }
}

function withRenderedTree(message: string): string {
  const json = getRenderResult()?.toJSON()
  return json == null ? message : `${message}\n\n${formatJson(json)}`
}

function appendElementTree(error: Error): Error {
  replaceMessageAndStackHeader(error, withRenderedTree(error.message))
  return error
}

function replaceMessageAndStackHeader(error: Error, message: string) {
  error.stack = error.stack?.replace(error.message, message)
  error.message = message
}
