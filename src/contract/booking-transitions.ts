// GENERATED FILE. Do not edit.
// Source: nabl-labconnect-backend/src/contract. Change it there, then run `pnpm contract:sync`.

/**
 * The booking state machine of PLAN A4 as data, plus the helpers both sides use
 * to decide what a user may do. Pure: no I/O, no clock.
 *
 * The backend's `booking/domain` transition function must go through this table;
 * the frontend uses `allowedActions` only as a fallback, because the booking
 * detail response already carries the server's `allowedActions`.
 */
import {
  BOOKING_EXIT_STATUSES,
  type BookingFlag,
  type BookingStatus,
  type DispatchMode,
  type RefundTrigger,
  type BookingViewer,
} from './enums';

/* ---------- actors ---------- */

/** Who performs a transition: one of the three roles, or the sweep job / payment webhook. */
export const TRANSITION_ACTORS = ['buyer', 'lab', 'admin', 'system'] as const;
export type TransitionActor = (typeof TRANSITION_ACTORS)[number];

/* ---------- actions ---------- */

/** Actions that change `bookings.status`. Each appears in `BOOKING_TRANSITIONS`. */
export const TRANSITION_ACTIONS = [
  'submit',
  'accept',
  'reject',
  'withdraw',
  'expire',
  'accept_counter',
  'decline_counter',
  'capture_payment',
  'expire_payment',
  'cancel',
  'record_dispatch',
  'check_in',
  'check_in_deviation',
  'reject_sample',
  'consent_deviation',
  'decline_deviation',
  'release_report',
  'raise_dispute',
  /** The buyer accepts the released report and closes the booking early (section 6.3). */
  'confirm_satisfied',
  'close_dispute_window',
  'close_dispute',
  /** The lab settles an open dispute itself, closing the booking (section 7.2). */
  'settle_dispute',
] as const;
export type TransitionAction = (typeof TRANSITION_ACTIONS)[number];

/**
 * Things a user can do on a booking that do not change its status. They are part
 * of `allowedActions` so the UI can show or hide every button from one list.
 */
export const AUXILIARY_ACTIONS = [
  'pay',
  'view_slips',
  'update_dispatch',
  'upload_report',
  'release_samples',
  'amend_report',
  /** The lab clarifies an open dispute (section 7.1); recorded on the timeline, no status change. */
  'clarify_dispute',
  'download_report',
  'create_share_link',
  'rate',
  'clear_flags',
  'process_refund',
] as const;
export type AuxiliaryAction = (typeof AUXILIARY_ACTIONS)[number];

/** Every action name. */
export const BOOKING_ACTIONS = [...TRANSITION_ACTIONS, ...AUXILIARY_ACTIONS] as const;
export type BookingAction = (typeof BOOKING_ACTIONS)[number];

/**
 * Values of `booking_events.type`: every action that is recorded, plus events
 * that are not user actions on the state machine.
 */
export const BOOKING_EVENT_TYPES = [
  ...TRANSITION_ACTIONS,
  /** The lab's counter, on bookings made before counters were removed. */
  'counter',
  'update_dispatch',
  'upload_report',
  /** Some samples' reports released while others are still being tested. */
  'release_samples',
  'amend_report',
  /** A lab's clarification on an open dispute (section 7.1). */
  'clarify_dispute',
  'rate',
  'clear_flags',
  'process_refund',
  'flag_set',
  'reminder_sent',
] as const;
export type BookingEventType = (typeof BOOKING_EVENT_TYPES)[number];

/* ---------- deadlines ---------- */

/** The stored deadlines a transition can depend on. */
export const BOOKING_DEADLINES = ['lab_respond_by', 'counter_respond_by', 'pay_by', 'dispute_until'] as const;
export type BookingDeadline = (typeof BOOKING_DEADLINES)[number];

/* ---------- the table ---------- */

export interface BookingTransition {
  /** `null` is "no booking yet": only `submit` starts from it. */
  from: BookingStatus | null;
  action: TransitionAction;
  actor: TransitionActor;
  to: BookingStatus;
  /** Set on the two `record_dispatch` rows: the mode that selects this row. */
  dispatchMode?: DispatchMode;
  /** A user action refused with `DEADLINE_PASSED` once this deadline has passed. */
  deadline?: BookingDeadline;
  /** A system action the sweep job applies once this deadline has passed. */
  timer?: BookingDeadline;
  /** The transition creates a refund under this rule of the PLAN A5 refund table. */
  refund?: RefundTrigger;
}

/**
 * PLAN A4, one row per (from, action, actor). Rows the plan writes with several
 * states or actors are expanded. Two names differ from the plan's wording:
 * "Reply deadline passes" is `expire`, and the system half of "Cancel, or payment
 * deadline passes" is `expire_payment`.
 */
export const BOOKING_TRANSITIONS: readonly BookingTransition[] = [
  { from: null, action: 'submit', actor: 'buyer', to: 'REQUESTED' },

  { from: 'REQUESTED', action: 'accept', actor: 'lab', to: 'ACCEPTED', deadline: 'lab_respond_by' },
  { from: 'REQUESTED', action: 'reject', actor: 'lab', to: 'REJECTED', deadline: 'lab_respond_by' },
  { from: 'REQUESTED', action: 'withdraw', actor: 'buyer', to: 'WITHDRAWN' },
  { from: 'REQUESTED', action: 'expire', actor: 'system', to: 'EXPIRED', timer: 'lab_respond_by' },
  { from: 'REQUESTED', action: 'reject', actor: 'system', to: 'REJECTED' },

  { from: 'COUNTERED', action: 'accept_counter', actor: 'buyer', to: 'ACCEPTED', deadline: 'counter_respond_by' },
  { from: 'COUNTERED', action: 'decline_counter', actor: 'buyer', to: 'WITHDRAWN', deadline: 'counter_respond_by' },
  { from: 'COUNTERED', action: 'expire', actor: 'system', to: 'EXPIRED', timer: 'counter_respond_by' },
  { from: 'COUNTERED', action: 'reject', actor: 'system', to: 'REJECTED' },

  { from: 'ACCEPTED', action: 'capture_payment', actor: 'system', to: 'PAID' },
  { from: 'ACCEPTED', action: 'cancel', actor: 'buyer', to: 'CANCELLED' },
  { from: 'ACCEPTED', action: 'expire_payment', actor: 'system', to: 'CANCELLED', timer: 'pay_by' },
  { from: 'ACCEPTED', action: 'cancel', actor: 'system', to: 'CANCELLED' },

  { from: 'PAID', action: 'record_dispatch', actor: 'buyer', to: 'SHIPPED', dispatchMode: 'courier' },
  { from: 'PAID', action: 'record_dispatch', actor: 'buyer', to: 'AWAITING_DROP', dispatchMode: 'in_person' },

  { from: 'PAID', action: 'cancel', actor: 'buyer', to: 'CANCELLED', refund: 'buyer_cancel' },
  { from: 'PAID', action: 'cancel', actor: 'lab', to: 'CANCELLED', refund: 'lab_cancel' },
  { from: 'PAID', action: 'cancel', actor: 'admin', to: 'CANCELLED', refund: 'admin_cancel' },
  { from: 'SHIPPED', action: 'cancel', actor: 'lab', to: 'CANCELLED', refund: 'lab_cancel' },
  { from: 'SHIPPED', action: 'cancel', actor: 'admin', to: 'CANCELLED', refund: 'admin_cancel' },
  { from: 'AWAITING_DROP', action: 'cancel', actor: 'lab', to: 'CANCELLED', refund: 'lab_cancel' },
  { from: 'AWAITING_DROP', action: 'cancel', actor: 'admin', to: 'CANCELLED', refund: 'admin_cancel' },

  { from: 'SHIPPED', action: 'check_in', actor: 'lab', to: 'IN_TESTING' },
  { from: 'AWAITING_DROP', action: 'check_in', actor: 'lab', to: 'IN_TESTING' },
  { from: 'SHIPPED', action: 'check_in_deviation', actor: 'lab', to: 'DEVIATION_PENDING' },
  { from: 'AWAITING_DROP', action: 'check_in_deviation', actor: 'lab', to: 'DEVIATION_PENDING' },
  { from: 'SHIPPED', action: 'reject_sample', actor: 'lab', to: 'INTAKE_REJECTED', refund: 'intake_rejected' },
  { from: 'AWAITING_DROP', action: 'reject_sample', actor: 'lab', to: 'INTAKE_REJECTED', refund: 'intake_rejected' },

  { from: 'DEVIATION_PENDING', action: 'consent_deviation', actor: 'buyer', to: 'IN_TESTING' },
  {
    from: 'DEVIATION_PENDING',
    action: 'decline_deviation',
    actor: 'buyer',
    to: 'INTAKE_REJECTED',
    refund: 'intake_rejected',
  },

  // The lab's share moves sample by sample as each report is released (`release_samples` and this row).
  { from: 'IN_TESTING', action: 'release_report', actor: 'lab', to: 'RELEASED' },
  { from: 'IN_TESTING', action: 'cancel', actor: 'admin', to: 'CANCELLED', refund: 'admin_cancel' },
  { from: 'DEVIATION_PENDING', action: 'cancel', actor: 'admin', to: 'CANCELLED', refund: 'admin_cancel' },

  { from: 'RELEASED', action: 'raise_dispute', actor: 'buyer', to: 'DISPUTED', deadline: 'dispute_until' },
  // The buyer is happy with the report and closes the booking early, before the window ends.
  { from: 'RELEASED', action: 'confirm_satisfied', actor: 'buyer', to: 'CLOSED' },
  { from: 'RELEASED', action: 'close_dispute_window', actor: 'system', to: 'CLOSED', timer: 'dispute_until' },
  { from: 'DISPUTED', action: 'close_dispute', actor: 'admin', to: 'CLOSED' },
  // The lab settles the dispute itself, without waiting for the admin.
  { from: 'DISPUTED', action: 'settle_dispute', actor: 'lab', to: 'CLOSED' },
];

/* ---------- lookups ---------- */

export interface TransitionOptions {
  /** Needed for `record_dispatch`, where the mode chooses between `SHIPPED` and `AWAITING_DROP`. */
  dispatchMode?: DispatchMode;
}

/**
 * The table row for this move, or `undefined` when the move is not allowed.
 * For `record_dispatch` a row is returned only when `options.dispatchMode` is given.
 */
export function findTransition(
  from: BookingStatus | null,
  action: TransitionAction,
  actor: TransitionActor,
  options: TransitionOptions = {},
): BookingTransition | undefined {
  return BOOKING_TRANSITIONS.find(
    (t) =>
      t.from === from &&
      t.action === action &&
      t.actor === actor &&
      (t.dispatchMode === undefined || t.dispatchMode === options.dispatchMode),
  );
}

/**
 * Whether the table has a row for (from, action, actor). This checks the table
 * only: deadlines, the one-counter rule and report coverage are facts the caller
 * must check as well (see `allowedActions` and the `deadline` field of the row).
 */
export function canTransition(
  from: BookingStatus | null,
  action: TransitionAction,
  actor: TransitionActor,
): boolean {
  return BOOKING_TRANSITIONS.some((t) => t.from === from && t.action === action && t.actor === actor);
}

/** The status the move leads to, or `null` when the move is not allowed. */
export function nextStatus(
  from: BookingStatus | null,
  action: TransitionAction,
  actor: TransitionActor,
  options: TransitionOptions = {},
): BookingStatus | null {
  return findTransition(from, action, actor, options)?.to ?? null;
}

/** The refund rule a move triggers, or `null` when it moves no money back (or is not allowed). */
export function refundTriggerFor(
  from: BookingStatus | null,
  action: TransitionAction,
  actor: TransitionActor,
): RefundTrigger | null {
  return BOOKING_TRANSITIONS.find((t) => t.from === from && t.action === action && t.actor === actor)?.refund ?? null;
}

/** True for the five exits: `REJECTED`, `EXPIRED`, `WITHDRAWN`, `CANCELLED`, `INTAKE_REJECTED`. */
export function isExit(status: BookingStatus): boolean {
  return (BOOKING_EXIT_STATUSES as readonly BookingStatus[]).includes(status);
}

/** True when nothing more can happen to the booking's status: an exit, or `CLOSED`. */
export function isTerminal(status: BookingStatus): boolean {
  return status === 'CLOSED' || isExit(status);
}

/* ---------- allowed actions ---------- */

/** The facts about a booking, beyond its status, that gate actions. */
export interface BookingActionContext {
  /** A counter row exists for the booking (bookings made before counters were removed). */
  counterUsed: boolean;
  /**
   * The deadline that governs the current status has passed and the sweep has not
   * caught up yet: `lab_respond_by` in `REQUESTED`, the counter's `respond_by` in
   * `COUNTERED`, `pay_by` in `ACCEPTED`. Ignored in other statuses.
   */
  deadlinePassed: boolean;
  /** Every sample being tested has a report: releasing them all releases the booking. */
  allSamplesCovered: boolean;
  /** At least one sample being tested has a draft report that can be released. */
  someSampleCovered: boolean;
  /** At least one sample's report is released while others are still being tested. */
  someSampleReleased: boolean;
  /** Now is before `dispute_until`. Only read in `RELEASED`. */
  disputeWindowOpen: boolean;
  /** Flags currently set on the booking. */
  flags: readonly BookingFlag[];
  /** The booking has a refund with status `pending`. */
  refundPending: boolean;
}

/** A booking with nothing special about it. `allowedActions` fills missing facts from this. */
export const DEFAULT_ACTION_CONTEXT: BookingActionContext = {
  counterUsed: false,
  deadlinePassed: false,
  allSamplesCovered: false,
  someSampleCovered: false,
  someSampleReleased: false,
  disputeWindowOpen: true,
  flags: [],
  refundPending: false,
};

const REPORT_VISIBLE: readonly BookingStatus[] = ['RELEASED', 'DISPUTED', 'CLOSED'];

function transitionGateOpen(t: BookingTransition, ctx: BookingActionContext): boolean {
  if (t.action === 'release_report' && !ctx.allSamplesCovered) return false;
  if (t.deadline === 'dispute_until') return ctx.disputeWindowOpen;
  if (t.deadline !== undefined && ctx.deadlinePassed) return false;
  return true;
}

function auxiliaryAllowed(
  action: AuxiliaryAction,
  status: BookingStatus,
  role: BookingViewer,
  ctx: BookingActionContext,
): boolean {
  switch (action) {
    case 'pay':
      return role === 'buyer' && status === 'ACCEPTED' && !ctx.deadlinePassed;
    case 'view_slips':
      return role === 'buyer' && (status === 'PAID' || status === 'SHIPPED' || status === 'AWAITING_DROP');
    case 'update_dispatch':
      return role === 'buyer' && (status === 'SHIPPED' || status === 'AWAITING_DROP');
    case 'upload_report':
      return role === 'lab' && status === 'IN_TESTING';
    case 'release_samples':
      return role === 'lab' && status === 'IN_TESTING' && ctx.someSampleCovered;
    case 'amend_report':
      return role === 'lab' && (status === 'RELEASED' || status === 'DISPUTED' || (status === 'IN_TESTING' && ctx.someSampleReleased));
    case 'clarify_dispute':
      return role === 'lab' && status === 'DISPUTED';
    case 'download_report':
      return REPORT_VISIBLE.includes(status) || (status === 'IN_TESTING' && ctx.someSampleReleased);
    case 'create_share_link':
      return role === 'buyer' && (REPORT_VISIBLE.includes(status) || (status === 'IN_TESTING' && ctx.someSampleReleased));
    case 'rate':
      return role === 'buyer' && REPORT_VISIBLE.includes(status);
    case 'clear_flags':
      return role === 'admin' && ctx.flags.length > 0;
    case 'process_refund':
      return role === 'admin' && ctx.refundPending;
  }
}

/**
 * What `role` may do on a booking in `status`, in `BOOKING_ACTIONS` order.
 * System actions and `submit` are never returned. `context` defaults to
 * `DEFAULT_ACTION_CONTEXT`; pass the real facts to get the real answer.
 *
 * The role alone is not enough to act: the caller must also own the booking
 * (the buyer's organisation or the lab's site). That check is the backend's.
 */
export function allowedActions(
  status: BookingStatus,
  role: BookingViewer,
  context: Partial<BookingActionContext> = {},
): BookingAction[] {
  const ctx: BookingActionContext = { ...DEFAULT_ACTION_CONTEXT, ...context };
  const allowed = new Set<BookingAction>();
  for (const t of BOOKING_TRANSITIONS) {
    if (t.from === status && t.actor === role && transitionGateOpen(t, ctx)) allowed.add(t.action);
  }
  for (const action of AUXILIARY_ACTIONS) {
    if (auxiliaryAllowed(action, status, role, ctx)) allowed.add(action);
  }
  return BOOKING_ACTIONS.filter((a) => allowed.has(a));
}

/* ---------- progress track ---------- */

/** The seven steps of the prototype's progress track, in order. */
export const PROGRESS_STEPS = ['requested', 'accepted', 'paid', 'sent', 'at_lab', 'testing', 'report'] as const;
export type ProgressStep = (typeof PROGRESS_STEPS)[number];

export const PROGRESS_STEP_LABELS: Record<ProgressStep, string> = {
  requested: 'Requested',
  accepted: 'Accepted',
  paid: 'Paid',
  sent: 'Sent',
  at_lab: 'At lab',
  testing: 'Testing',
  report: 'Report',
};

const PROGRESS_INDEX: Partial<Record<BookingStatus, number>> = {
  REQUESTED: 0,
  COUNTERED: 0,
  ACCEPTED: 1,
  PAID: 2,
  SHIPPED: 3,
  AWAITING_DROP: 3,
  DEVIATION_PENDING: 4,
  IN_TESTING: 5,
  RELEASED: 6,
  DISPUTED: 6,
  CLOSED: 6,
};

/**
 * Index (0 to 6) into `PROGRESS_STEPS` of the step the booking is at.
 * Steps before it are done. For an exit status pass `exitedFrom`, the status the
 * booking held just before it left the flow (`booking_events.from_status` of the
 * exit event): the result is the step where the flow stopped. Without it the
 * result is 0.
 */
export function progressIndex(status: BookingStatus, exitedFrom?: BookingStatus | null): number {
  const own = PROGRESS_INDEX[status];
  if (own !== undefined) return own;
  return (exitedFrom ? PROGRESS_INDEX[exitedFrom] : undefined) ?? 0;
}
