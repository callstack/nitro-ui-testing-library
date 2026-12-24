// Decides which recognizers a touch runs, following the rules NitroUI applies
// on a device: UIKit's on iOS, and the `TouchArbiter` that copies them on
// Android.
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

/**
 * How a recognizer takes part in one quick tap:
 *
 * - `press`: a long press that needs no hold. It begins on touch down and
 *   ends on touch up.
 * - `tap`: a tap needing one tap and one touch. It recognizes on touch up.
 * - `fails-on-up`: anything else the finger touches, such as a pan, a long
 *   press that needs a hold, or a scroll view's pan. It fails when the touch
 *   ends without moving.
 * - `fails-later`: a tap needing more taps. It waits for the next tap, and
 *   fails once the double-tap timeout passes.
 */
export type TouchRole = 'press' | 'tap' | 'fails-on-up' | 'fails-later'

/** The parts of NitroUI's gesture recognizer spec the arbiter reads. */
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

/** The recognizers one touch reaches. */
export type Touch = {
  participants: Participant[]
  /** Whether a press or tap recognizer is reachable, enabled or not. */
  canRun: boolean
  /** Whether a disposed press or tap recognizer was skipped. */
  skippedDisposed: boolean
  /** Whether `isUserInteractionEnabled={false}` keeps the touch from `element`. */
  blocked: boolean
}

type GestureRelation = (recognizer: never, other: unknown) => boolean

type Phase = 'possible' | 'waiting' | 'began' | 'ended' | 'cancelled' | 'failed'

export type Participant = {
  recognizer: TouchRecognizer
  /** The host element the recognizer is attached to. */
  host: TestInstance
  view: unknown
  role: TouchRole
  phase: Phase
  /** A scroll view's pan belongs to the scroll view, so nothing is notified. */
  notifies: boolean
}

type RelationAnswers = { together?: boolean; waits?: boolean }

/** A handler call, with the state the recognizer had when it was queued. */
type Notification = { participant: Participant; state: number }

const STATE_BY_PHASE: Record<Phase, number> = {
  possible: GestureState.Possible,
  waiting: GestureState.Possible,
  began: GestureState.Began,
  ended: GestureState.Ended,
  cancelled: GestureState.Cancelled,
  failed: GestureState.Failed,
}

/**
 * Runs one quick tap through the recognizers `collectTouch()` found. Like on
 * a device, gestures are exclusive by default:
 *
 * - On touch down, long presses that need no hold begin, innermost first.
 * - On touch up, presses end, taps recognize, innermost first, and the other
 *   recognizers fail. A recognizer a handler disabled, disposed or unmounted
 *   by then is cancelled: one that began gets `Cancelled`, unless its view is
 *   gone, and the others fail. Taps needing more taps fail after the touch.
 * - A press still waiting when the touch ends begins and ends as soon as the
 *   recognizers it waits for fail, even after the double-tap timeout.
 * - A recognizer that's ready fails while one it can't run with is active,
 *   and waits while one it requires to fail is still undecided. Once the
 *   arbiter lets it begin, it asks `gestureRecognizerShouldBegin`. A waiting
 *   recognizer tries again whenever another one fails.
 * - When one recognizes, the undecided ones that can't run with it fail. Two
 *   run together when either one's `shouldRecognizeSimultaneouslyWith`
 *   returns `true`.
 * - A requires B to fail when A's `shouldRequireFailureOf(B)` or B's
 *   `shouldBeRequiredToFailBy(A)` returns `true`.
 *
 * `notify` calls a recognizer's handler, its state set to the one it had
 * when the handler was queued.
 * Handlers run in order at the end of each phase, inside `act()`. A tap that
 * waits for a double tap recognizes right after the touch, not after the
 * double-tap timeout.
 */
export async function runTouch(
  { participants }: Touch,
  notify: (recognizer: TouchRecognizer, view: unknown) => void,
): Promise<void> {
  const relations = new Map<TouchRecognizer, Map<TouchRecognizer, RelationAnswers>>()
  const notifications: Notification[] = []

  for (const participant of participants) participant.recognizer.numberOfTouches = 1
  try {
    // Touch down.
    for (const participant of participants) {
      if (participant.role === 'press' && participant.phase === 'possible') attempt(participant)
    }

    await runNotifications()

    // Touch up. A recognizer that a handler turned off, disposed or unmounted
    // during the touch is cancelled before the others decide.
    cancelChanged()

    for (const participant of participants) liftFinger(participant)

    // Presses that began after their turn in the loop, once the recognizers
    // they waited for failed.
    endPresses()
    await runNotifications()

    // The double-tap timeout passes. Touch-up handlers can have changed the
    // recognizers that are still waiting.
    cancelChanged()
    for (const participant of participants) {
      if (participant.role === 'fails-later' && isUndecided(participant)) fail(participant)
    }

    // Recognizers still waiting wait for each other, so none ever begins.
    for (const participant of participants) {
      if (isUndecided(participant)) setPhase(participant, 'failed')
    }

    endPresses()
    await runNotifications()
  } finally {
    for (const { recognizer } of participants) {
      recognizer.state = GestureState.Possible
      recognizer.numberOfTouches = 0
    }
  }

  function cancelChanged() {
    for (const participant of participants) {
      if (!isCancelled(participant)) continue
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

  function endPresses() {
    for (const participant of participants) {
      if (participant.role === 'press' && participant.phase === 'began') {
        setPhase(participant, 'ended')
        queue(participant)
      }
    }
  }

  function queue(participant: Participant) {
    notifications.push({ participant, state: participant.recognizer.state })
  }

  /** A recognizer is ready to leave `possible`. */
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
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- each recognizer's callbacks take that recognizer's own class
    if (recognizer.gestureRecognizerShouldBegin?.(recognizer as never, view) === false) {
      fail(participant)
      return
    }

    setPhase(participant, participant.role === 'press' ? 'began' : 'ended')
    queue(participant)
    recognized(participant)
  }

  function decide(candidate: Participant): 'begin' | 'wait' | 'fail' {
    let waits = false
    for (const other of participants) {
      if (other === candidate || isFinished(other) || !other.recognizer.isEnabled) continue
      if (requiresFailure(candidate, other)) {
        if (isUndecided(other)) waits = true
        else return 'fail'
      } else if (other.phase === 'began' && !simultaneous(candidate, other)) {
        return 'fail'
      }
    }

    return waits ? 'wait' : 'begin'
  }

  /** Fails the undecided recognizers that can't run with `winner`. */
  function recognized(winner: Participant) {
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

  /** Each relation is asked once per pair in a touch, like on Android. */
  function relationAnswers(a: TouchRecognizer, b: TouchRecognizer): RelationAnswers {
    let forA = relations.get(a)
    if (forA === undefined) relations.set(a, (forA = new Map<TouchRecognizer, RelationAnswers>()))
    let answers = forA.get(b)
    if (answers === undefined) forA.set(b, (answers = {}))
    return answers
  }

  async function runNotifications() {
    for (const { participant, state } of notifications.splice(0)) {
      if (!participant.notifies) continue
      const { recognizer, view } = participant
      recognizer.state = state
      try {
        // Native code ignores what handlers return. Passing a returned promise
        // to `act()` would wait for it, deadlocking when it settles only after
        // the gesture, e.g. an async submit the test resolves later.
        await act(() => {
          notify(recognizer, view)
        })
      } finally {
        recognizer.state = STATE_BY_PHASE[participant.phase]
      }
    }
  }
}

/**
 * Finds the recognizers a touch on `element` reaches: the enabled ones on
 * `element` and its ancestors, and the pan of each scroll view around it,
 * innermost first. A view with `isUserInteractionEnabled={false}` and its
 * subtree get no touch. Disposed recognizers are detached on a device, so
 * they're left out.
 */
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

/**
 * A recognizer that handlers disabled or disposed during the touch, or whose
 * view they unmounted. A device cancels it: a detached view's gestures are
 * cancelled, and `dispose()` detaches a recognizer.
 */
function isCancelled(participant: Participant): boolean {
  const { phase, recognizer, host } = participant
  if (isFinished(participant) || phase === 'ended') return false
  return !recognizer.isEnabled || recognizer.testOnly_isDisposed === true || !isMounted(host)
}

/** A recognizer that failed or was cancelled, so it takes no more part. */
function isFinished(participant: Participant): boolean {
  return participant.phase === 'failed' || participant.phase === 'cancelled'
}

function isUndecided(participant: Participant): boolean {
  return participant.phase === 'possible' || participant.phase === 'waiting'
}

/** Like UIKit, a tap doesn't fail a tap that needs more taps. */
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
