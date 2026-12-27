import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import { FakeTapGestureRecognizer, GestureState } from '../helpers/gestures'
import { HOST_SCROLL_VIEW } from '../helpers/host-components'
import {
  findLastIndex,
  getGestureRecognizers,
  hostAncestorsOrSelf,
  isInteractionDisabled,
} from './hit-test'
import { isMounted } from './is-mounted'

export type TouchRole = 'press' | 'tap' | 'fails-on-up' | 'fails-later'

export type TouchRecognizer = {
  isEnabled: boolean
  numberOfTouches: number
  state: number
  readonly testOnly_isDisposed?: boolean
  numberOfTapsRequired?: number
  gestureRecognizerShouldBegin?: (recognizer: never, view: unknown) => boolean
  shouldRecognizeSimultaneouslyWith?: GestureRelation
  shouldRequireFailureOf?: GestureRelation
  shouldBeRequiredToFailBy?: GestureRelation
}

export type Touch = {
  participants: Participant[]
  canRun: boolean
  skippedDisposed: boolean
  blocked: boolean
}

type GestureRelation = (recognizer: never, other: unknown) => boolean

type Phase = 'possible' | 'waiting' | 'began' | 'ended' | 'cancelled' | 'failed'

export type Participant = {
  recognizer: TouchRecognizer
  host: TestInstance
  view: unknown
  role: TouchRole
  phase: Phase
  notifies: boolean
}

type RelationAnswers = { together?: boolean; waits?: boolean }

type Notification = { participant: Participant; stateWhenQueued: number }

const STATE_BY_PHASE: Record<Phase, number> = {
  possible: GestureState.Possible,
  waiting: GestureState.Possible,
  began: GestureState.Began,
  ended: GestureState.Ended,
  cancelled: GestureState.Cancelled,
  failed: GestureState.Failed,
}

// Ref: https://github.com/margelo/nitro-ui/blob/77846d1f76127f5299903b752654e50d94bfb5ad/packages/nitro-ui-renderer/android/src/main/java/com/margelo/nitro/renderer/TouchArbiter.kt
// NitroUI's Android arbiter copies UIKit's rules, and this function follows it.
export async function runTouch(
  { participants }: Touch,
  notify: (recognizer: TouchRecognizer, view: unknown) => void,
): Promise<void> {
  const relations = new Map<TouchRecognizer, Map<TouchRecognizer, RelationAnswers>>()
  const notifications: Notification[] = []

  for (const participant of participants) participant.recognizer.numberOfTouches = 1
  try {
    touchDown()
    await runNotifications()
    touchUp()
    await runNotifications()
    passDoubleTapTimeout()
    await runNotifications()
  } finally {
    for (const { recognizer } of participants) {
      recognizer.state = GestureState.Possible
      recognizer.numberOfTouches = 0
    }
  }

  function touchDown() {
    for (const participant of participants) {
      if (participant.role === 'press' && participant.phase === 'possible') attempt(participant)
    }
  }

  function touchUp() {
    cancelChangedByHandlers()
    for (const participant of participants) liftFinger(participant)
    endPressesThatBeganLate()
  }

  // External fact: a tap that waits for a second tap outlives the touch. It fails only after the
  // double-tap timeout, and then the gestures that wait for it can begin.
  function passDoubleTapTimeout() {
    cancelChangedByHandlers()
    for (const participant of participants) {
      if (participant.role === 'fails-later' && isUndecided(participant)) fail(participant)
    }

    failWaitingForEachOther()
    endPressesThatBeganLate()
  }

  function failWaitingForEachOther() {
    for (const participant of participants) {
      if (isUndecided(participant)) setPhase(participant, 'failed')
    }
  }

  function cancelChangedByHandlers() {
    for (const participant of participants) {
      if (!isDisabledOrDetached(participant)) continue
      if (participant.phase === 'began' && isMounted(participant.host)) {
        setPhase(participant, 'cancelled')
        queue(participant)
        retryWaiting()
      } else {
        fail(participant)
      }
    }
  }

  function liftFinger(participant: Participant) {
    const { role, phase } = participant
    if (role === 'press' && phase === 'began') {
      setPhase(participant, 'ended')
      queue(participant)
    } else if (role === 'tap' && phase === 'possible') {
      attempt(participant)
    } else if (role === 'press' && phase === 'waiting') {
      // Decided once the recognizers it waits for are.
    } else if (role !== 'fails-later' && isUndecided(participant)) {
      fail(participant)
    }
  }

  function endPressesThatBeganLate() {
    for (const participant of participants) {
      if (participant.role === 'press' && participant.phase === 'began') {
        setPhase(participant, 'ended')
        queue(participant)
      }
    }
  }

  function queue(participant: Participant) {
    notifications.push({ participant, stateWhenQueued: participant.recognizer.state })
  }

  function attempt(participant: Participant) {
    const decision = decide(participant)
    if (decision === 'wait') {
      participant.phase = 'waiting'
      return
    }

    if (decision === 'fail') {
      fail(participant)
      return
    }

    const { recognizer, view } = participant
    // External fact: Android asks `gestureRecognizerShouldBegin` only after the arbiter lets the
    // recognizer begin, so an app sees no call for a gesture that lost.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- each recognizer's callbacks take that recognizer's own class
    if (recognizer.gestureRecognizerShouldBegin?.(recognizer as never, view) === false) {
      fail(participant)
      return
    }

    setPhase(participant, participant.role === 'press' ? 'began' : 'ended')
    queue(participant)
    failPreventedBy(participant)
  }

  // External fact: on a device, gestures are exclusive. One that is ready to begin waits while a
  // gesture it requires to fail is undecided, and fails while one it can't run with is active.
  function decide(candidate: Participant): 'begin' | 'wait' | 'fail' {
    let waits = false
    for (const other of participants) {
      if (other === candidate || hasFailedOrCancelled(other) || !other.recognizer.isEnabled)
        continue
      if (requiresFailure(candidate, other)) {
        if (isUndecided(other)) waits = true
        else return 'fail'
      } else if (other.phase === 'began' && !simultaneous(candidate, other)) {
        return 'fail'
      }
    }

    return waits ? 'wait' : 'begin'
  }

  // External fact: when a gesture begins, the undecided ones that can't run with it fail.
  function failPreventedBy(winner: Participant) {
    const prevented = participants.filter((other) => {
      if (other === winner || !isUndecided(other)) return false
      const waits = requiresFailure(other, winner)
      const together = !waits && simultaneous(winner, other)
      return !together && (waits || canPrevent(winner, other))
    })
    for (const other of prevented) setPhase(other, 'failed')
    if (prevented.length > 0) retryWaiting()
  }

  function fail(participant: Participant) {
    setPhase(participant, 'failed')
    retryWaiting()
  }

  function retryWaiting() {
    for (const participant of participants) {
      if (participant.phase === 'waiting') {
        participant.phase = 'possible'
        attempt(participant)
      }
    }
  }

  function simultaneous(a: Participant, b: Participant): boolean {
    const answers = relationAnswers(a.recognizer, b.recognizer)
    answers.together ??=
      relate(a.recognizer, 'shouldRecognizeSimultaneouslyWith', b.recognizer) ||
      relate(b.recognizer, 'shouldRecognizeSimultaneouslyWith', a.recognizer)
    relationAnswers(b.recognizer, a.recognizer).together = answers.together
    return answers.together
  }

  function requiresFailure(waiter: Participant, other: Participant): boolean {
    const answers = relationAnswers(waiter.recognizer, other.recognizer)
    answers.waits ??=
      relate(waiter.recognizer, 'shouldRequireFailureOf', other.recognizer) ||
      relate(other.recognizer, 'shouldBeRequiredToFailBy', waiter.recognizer)
    return answers.waits
  }

  // External fact: Android asks each relation once per pair in a touch, even when a recognizer has to
  // wait and try again.
  function relationAnswers(a: TouchRecognizer, b: TouchRecognizer): RelationAnswers {
    let forA = relations.get(a)
    if (forA === undefined) relations.set(a, (forA = new Map<TouchRecognizer, RelationAnswers>()))
    let answers = forA.get(b)
    if (answers === undefined) forA.set(b, (answers = {}))
    return answers
  }

  async function runNotifications() {
    for (const { participant, stateWhenQueued } of notifications.splice(0)) {
      if (!participant.notifies) continue
      const { recognizer, view } = participant
      recognizer.state = stateWhenQueued
      try {
        // External fact: native code ignores what handlers return. If `act()` got a returned promise,
        // the tap would wait for it, and hang when it settles only after the tap.
        await act(() => {
          notify(recognizer, view)
        })
      } finally {
        recognizer.state = STATE_BY_PHASE[participant.phase]
      }
    }
  }
}

export function collectTouch(
  element: TestInstance,
  roleOf: (recognizer: TouchRecognizer) => TouchRole,
): Touch {
  const chain = hostAncestorsOrSelf(element)
  const blockedAt = findLastIndex(chain, isInteractionDisabled)
  const touch: Touch = {
    participants: [],
    canRun: false,
    skippedDisposed: false,
    blocked: blockedAt !== -1,
  }
  const seen = new Set<TouchRecognizer>()

  for (const host of chain.slice(blockedAt + 1)) {
    for (const recognizer of getGestureRecognizers(host)) {
      if (recognizer == null || seen.has(recognizer)) continue
      seen.add(recognizer)
      const role = roleOf(recognizer)
      const runnable = role === 'press' || role === 'tap'
      if (recognizer.testOnly_isDisposed) {
        touch.skippedDisposed ||= runnable
        continue
      }

      touch.canRun ||= runnable
      if (recognizer.isEnabled) touch.participants.push(participant(recognizer, host, role, true))
    }

    const scrollPan = getScrollPan(host)
    if (scrollPan?.isEnabled) {
      touch.participants.push(participant(scrollPan, host, 'fails-on-up', false))
    }
  }

  return touch
}

function participant(
  recognizer: TouchRecognizer,
  host: TestInstance,
  role: TouchRole,
  notifies: boolean,
): Participant {
  return { recognizer, host, view: host.refValue, role, phase: 'possible', notifies }
}

function getScrollPan(host: TestInstance): TouchRecognizer | undefined {
  if (host.type !== HOST_SCROLL_VIEW) return undefined
  const view: { panGestureRecognizer?: TouchRecognizer } | null = host.refValue
  return view != null && 'panGestureRecognizer' in view ? view.panGestureRecognizer : undefined
}

function setPhase(participant: Participant, phase: Phase) {
  participant.phase = phase
  participant.recognizer.state = STATE_BY_PHASE[phase]
}

// External fact: a device cancels the gestures of a detached view, and `dispose()` detaches a
// recognizer from its view.
function isDisabledOrDetached(participant: Participant): boolean {
  const { phase, recognizer, host } = participant
  if (hasFailedOrCancelled(participant) || phase === 'ended') return false
  return !recognizer.isEnabled || recognizer.testOnly_isDisposed === true || !isMounted(host)
}

function hasFailedOrCancelled(participant: Participant): boolean {
  return participant.phase === 'failed' || participant.phase === 'cancelled'
}

function isUndecided(participant: Participant): boolean {
  return participant.phase === 'possible' || participant.phase === 'waiting'
}

// External fact: in UIKit, a tap doesn't fail a tap that needs more taps.
function canPrevent(winner: Participant, other: Participant): boolean {
  const winnerTap = winner.recognizer
  const otherTap = other.recognizer
  if (!(winnerTap instanceof FakeTapGestureRecognizer)) return true
  if (!(otherTap instanceof FakeTapGestureRecognizer)) return true
  return otherTap.numberOfTapsRequired <= winnerTap.numberOfTapsRequired
}

function relate(
  recognizer: TouchRecognizer,
  relation:
    | 'shouldRecognizeSimultaneouslyWith'
    | 'shouldRequireFailureOf'
    | 'shouldBeRequiredToFailBy',
  other: TouchRecognizer,
): boolean {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- each recognizer's callbacks take that recognizer's own class
  return recognizer[relation]?.(recognizer as never, other) === true
}
