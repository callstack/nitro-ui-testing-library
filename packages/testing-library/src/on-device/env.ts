import type { Env as SimulatedEnv } from '../env'

/** Where the tests run, for steps that make sense in only one place. */
export const Env: typeof SimulatedEnv = {
  runner: 'device',
}
