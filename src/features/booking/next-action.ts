/**
 * What the next-action box of the booking page says and offers, per role and status, and the
 * one-line "what happens next" of a booking row. Pure: the wording is the prototype's
 * (`nextBox`, `nextLine`), adjusted to PLAN section 1, and every button is shown only when the
 * API's `allowedActions` permits its action.
 */
import { isAdminRole } from '@/contract';
import type { BookingAction, BookingDetail, BookingListItem, Role } from '@/contract';
import { BOOKING_STATUS_META, isExitStatus, type NextActionTone } from '@/components/booking';
import type { IconName } from '@/components/ui';
import { formatDate, formatDateTime, formatINR, plural, timeLeft, type DateInput } from '@/lib/format';
import { DISPUTE_REASON_LABEL } from '@/features/disputes/forms';
import { CANCELLED_BY_LABEL, HAZARD_LABEL, REJECT_REASON_LABEL, sampleTitle, samplesText } from './labels';

/** Actions run by the shared dialogs of `ActionDialogs.tsx` (request, decision, old counters, cancel before payment). */
export const WIRED_ACTIONS = [
  'withdraw',
  'cancel',
  'accept',
  'reject',
  'accept_counter',
  'decline_counter',
  'alternatives',
] as const;
export type WiredAction = (typeof WIRED_ACTIONS)[number];

/**
 * The rest of the booking journey: payment, slips, dispatch, intake, deviation, reports, cancelling
 * after payment, disputes, ratings and the admin's controls. Run by `useJourneyActions`
 * (`JourneyActions.tsx`).
 */
export const JOURNEY_ACTIONS = [
  'pay',
  'view_slips',
  'record_dispatch',
  'update_dispatch',
  'cancel_paid',
  'consent_deviation',
  'decline_deviation',
  'download_report',
  'create_share_link',
  'lab_cancel',
  'check_in',
  'upload_report',
  'amend_report',
  'clarify_dispute',
  'settle_dispute',
  'raise_dispute',
  'confirm_satisfied',
  'rate',
  'close_dispute',
  'clear_flags',
  'admin_cancel',
  'process_refund',
] as const;
export type JourneyAction = (typeof JOURNEY_ACTIONS)[number];

export type UiAction = WiredAction | JourneyAction;

export function isJourneyAction(action: UiAction): action is JourneyAction {
  return (JOURNEY_ACTIONS as readonly string[]).includes(action);
}

/** The contract action that must be in `allowedActions` for a button to show. `null`: no API action behind it. */
export const REQUIRED_ACTION: Record<UiAction, BookingAction | null> = {
  withdraw: 'withdraw',
  cancel: 'cancel',
  accept: 'accept',
  reject: 'reject',
  accept_counter: 'accept_counter',
  decline_counter: 'decline_counter',
  alternatives: null,
  pay: 'pay',
  view_slips: 'view_slips',
  record_dispatch: 'record_dispatch',
  update_dispatch: 'update_dispatch',
  cancel_paid: 'cancel',
  consent_deviation: 'consent_deviation',
  decline_deviation: 'decline_deviation',
  download_report: 'download_report',
  create_share_link: 'create_share_link',
  raise_dispute: 'raise_dispute',
  confirm_satisfied: 'confirm_satisfied',
  rate: 'rate',
  lab_cancel: 'cancel',
  check_in: 'check_in',
  upload_report: 'upload_report',
  amend_report: 'amend_report',
  clarify_dispute: 'clarify_dispute',
  settle_dispute: 'settle_dispute',
  close_dispute: 'close_dispute',
  clear_flags: 'clear_flags',
  admin_cancel: 'cancel',
  process_refund: 'process_refund',
};

export interface NextButton {
  action: UiAction;
  label: string;
  variant?: 'primary' | 'danger';
  icon?: IconName;
  /** Shown but not usable, with the reason as a tooltip. */
  disabledReason?: string;
}

export interface NextAction {
  tone: NextActionTone;
  title: string;
  /** Sentences shown one per line under the title. */
  lines: string[];
  buttons: NextButton[];
}

type ButtonSpec = NextButton;

/** "3 h 20 min" for a deadline still ahead; null once it has passed. */
function within(deadline: DateInput, now: number): string | null {
  const left = timeLeft(deadline, now);
  return left === 'overdue' || left === '—' ? null : left.replace(/ left$/, '');
}

function sentence(text: string): string {
  const trimmed = text.trim();
  return /[.!?”"]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function hasUnpricedLine(booking: Pick<BookingDetail, 'lines'>): boolean {
  return booking.lines.some((line) => line.unitPricePaise === null);
}

/** The lab's counter in words: "New arrival date: 7 Dec 2026 · price change: +₹500". */
export function counterSummary(counter: NonNullable<BookingDetail['counter']>): string {
  const parts: string[] = [];
  if (counter.proposedDate) parts.push(`New arrival date: ${formatDate(counter.proposedDate)}`);
  if (counter.priceAdjustmentPaise !== 0) {
    parts.push(`${parts.length ? 'price' : 'Price'} change: ${formatINR(counter.priceAdjustmentPaise, { signed: true })}`);
  }
  if (counter.proposedQtyPerSample) {
    parts.push(`${parts.length ? 'quantity' : 'Quantity'} per sample: ${counter.proposedQtyPerSample}`);
  }
  return parts.join(' · ');
}

/** The samples that go on after the lab's review: accepted at review, or anything after it. */
export function liveSamples(booking: Pick<BookingDetail, 'samples'>): BookingDetail['samples'] {
  return booking.samples.filter((sample) => sample.status !== 'rejected' && sample.status !== 'requested');
}

/** "2 samples (TMT bars, 16 mm + 1 more)", or "the sample (TMT bars, 16 mm)" for one. */
function samplesPhrase(samples: readonly { name: string }[]): string {
  const names = samples.map((sample) => sample.name);
  return names.length === 1 ? `1 sample (${names[0]})` : `${plural(names.length, 'sample')} (${samplesText(names)})`;
}

/** "TMT bars, 16 mm: Intake found: seal broken." for each sample waiting on the buyer's consent. */
export function deviationLines(booking: Pick<BookingDetail, 'samples'>): string[] {
  return booking.samples
    .filter((sample) => sample.status === 'deviation')
    .map((sample) => sentence(`${sampleTitle(sample)}: ${sample.intake?.note ?? 'deviation found at intake'}`));
}

function currentReport(booking: BookingDetail) {
  return booking.reports.find((report) => report.status === 'released') ?? null;
}

function dispatchPhrase(booking: BookingDetail): string {
  const dispatch = booking.dispatch;
  if (!dispatch) return '';
  const how = dispatch.mode === 'courier' ? `${dispatch.courierName ?? 'courier'} ${dispatch.awbNo ?? ''}`.trim() : 'in person';
  return ` (${how}, due ${formatDate(dispatch.expectedArrival)})`;
}

function exitAction(booking: BookingDetail, role: Role): Omit<NextAction, 'buttons'> & { buttons: ButtonSpec[] } {
  const lastEvent = booking.events[booking.events.length - 1];
  let why = lastEvent?.text ?? '';
  if (booking.status === 'REJECTED' && booking.rejectReason) {
    why = `${REJECT_REASON_LABEL[booking.rejectReason]}${booking.rejectNote ? `: ${booking.rejectNote}` : ''}`;
  } else if (booking.status === 'CANCELLED' && booking.cancelReason) {
    why = `Cancelled by ${booking.cancelledBy ? CANCELLED_BY_LABEL[booking.cancelledBy] : 'Lab Connect'}: ${booking.cancelReason}`;
  }
  const money = booking.refund
    ? `Refund of ${formatINR(booking.refund.amountPaise)} is ${booking.refund.status}.`
    : booking.payment
      ? ''
      : 'No payment was taken.';
  const buttons: ButtonSpec[] = [];
  if (role === 'buyer' && (booking.status === 'EXPIRED' || booking.status === 'REJECTED')) {
    buttons.push({ action: 'alternatives', label: 'See other labs for these tests', variant: 'primary' });
  }
  if (isAdminRole(role)) buttons.push({ action: 'process_refund', label: 'Process refund', variant: 'primary' });
  return {
    tone: 'bad',
    title: BOOKING_STATUS_META[booking.status].label,
    lines: [why ? sentence(why) : '', money].filter(Boolean),
    buttons,
  };
}

function buyerAction(booking: BookingDetail, now: number): Omit<NextAction, 'buttons'> & { buttons: ButtonSpec[] } {
  const lab = booking.lab.name;
  const flags = booking.flags;
  switch (booking.status) {
    case 'REQUESTED': {
      const left = within(booking.deadlines.labRespondBy, now);
      return {
        tone: 'calm',
        title: `Waiting for ${lab}`,
        lines: [
          left
            ? `The lab replies within ${left}. If it doesn’t, the request expires and we suggest other labs.`
            : 'The lab’s time to reply has passed. The request expires shortly and we suggest other labs.',
        ],
        buttons: [{ action: 'withdraw', label: 'Withdraw request' }],
      };
    }
    case 'COUNTERED': {
      const counter = booking.counter;
      const left = within(counter?.respondBy ?? booking.deadlines.counterRespondBy, now);
      return {
        tone: 'action',
        title: 'The lab proposed changes',
        lines: [
          counter ? counterSummary(counter) : '',
          counter ? `“${counter.note}”` : '',
          left ? `Reply within ${left}.` : 'The time to reply has passed. The request expires shortly.',
        ].filter(Boolean),
        buttons: [
          { action: 'accept_counter', label: 'Accept changes', variant: 'primary' },
          { action: 'decline_counter', label: 'Decline' },
        ],
      };
    }
    case 'ACCEPTED': {
      const rejected = booking.samples.filter((sample) => sample.status === 'rejected');
      return {
        tone: 'action',
        title: `Pay ${formatINR(booking.price.totalPaise)} to confirm`,
        lines: [
          `${lab} accepted${rejected.length ? ` ${liveSamples(booking).length} of ${booking.samples.length} samples` : ''}. Pay by ${formatDateTime(booking.deadlines.payBy)} (${timeLeft(booking.deadlines.payBy, now)}) or the booking is cancelled. Your money is held until the reports are released.`,
          ...rejected.map((sample) =>
            sentence(
              `Not accepted: ${sampleTitle(sample)}${sample.rejectReason ? ` (${REJECT_REASON_LABEL[sample.rejectReason].toLowerCase()}${sample.rejectNote ? `: ${sample.rejectNote}` : ''})` : ''}. You don’t pay for it`,
            ),
          ),
        ],
        buttons: [
          { action: 'pay', label: 'Pay now', variant: 'primary' },
          { action: 'cancel', label: 'Cancel booking' },
        ],
      };
    }
    case 'PAID': {
      const count = liveSamples(booking).length;
      return {
        tone: 'action',
        title: count === 1 ? 'Print the sample slip and send the sample' : 'Print the sample slips and send the samples',
        lines: [
          `${count === 1 ? 'Attach the slip to the container' : `Attach one slip to each of the ${plural(count, 'container')}`}, then record how you sent ${count === 1 ? 'it' : 'them'}. Due at the lab on ${formatDate(booking.requestedDate)}.`,
        ],
        buttons: [
          { action: 'view_slips', label: 'Print sample slips', icon: 'print' },
          { action: 'record_dispatch', label: 'Record dispatch', variant: 'primary', icon: 'truck' },
          { action: 'cancel_paid', label: 'Cancel booking', variant: 'danger' },
        ],
      };
    }
    case 'SHIPPED':
    case 'AWAITING_DROP': {
      const late = flags.includes('not_arrived');
      return {
        tone: late ? 'bad' : 'calm',
        title: booking.status === 'SHIPPED' ? 'On its way to the lab' : 'Drop the samples at the lab',
        lines: [
          late
            ? 'The lab hasn’t received it yet. Check with your courier or correct the AWB.'
            : `The lab checks the samples in against this booking when they arrive (${formatDate(booking.dispatch?.expectedArrival ?? booking.requestedDate)}).`,
        ],
        buttons: [
          { action: 'view_slips', label: 'View sample slips' },
          { action: 'update_dispatch', label: 'Update dispatch details', variant: late ? 'primary' : undefined },
        ],
      };
    }
    case 'DEVIATION_PENDING':
      return {
        tone: 'action',
        title: 'The lab needs your consent',
        lines: [
          ...deviationLines(booking),
          'Choose the samples to test anyway; their reports note the deviation. The samples you don’t choose are not tested and are refunded in full.',
        ],
        buttons: [
          { action: 'consent_deviation', label: 'Choose samples to test', variant: 'primary' },
          { action: 'decline_deviation', label: 'Decline all and get refund', variant: 'danger' },
        ],
      };
    case 'IN_TESTING': {
      const released = booking.samples.filter((sample) => sample.status === 'released').length;
      const tested = released + booking.samples.filter((sample) => sample.status === 'in_testing').length;
      return {
        tone: released ? 'action' : 'calm',
        title: 'Testing in progress',
        lines: [
          released ? `${released} of ${tested} reports released. Open them under Reports below.` : '',
          booking.deadlines.reportDueDate ? `Reports expected by ${formatDate(booking.deadlines.reportDueDate)}.` : '',
        ].filter(Boolean),
        buttons: [],
      };
    }
    case 'RELEASED': {
      const report = currentReport(booking);
      return {
        tone: 'action',
        title: booking.reports.filter((report) => report.status === 'released').length > 1 ? 'Your reports are ready' : 'Your report is ready',
        lines: [
          `${report ? `Released on ${formatDate(report.releasedAt)}, ULR ${report.ulr}. ` : ''}Confirm you’re satisfied to close the booking, or raise a dispute until ${formatDate(booking.deadlines.disputeUntil)} if something looks wrong.`,
        ],
        buttons: [
          { action: 'download_report', label: 'Download report', variant: 'primary' },
          { action: 'create_share_link', label: 'Create share link' },
          { action: 'confirm_satisfied', label: 'Confirm satisfied', icon: 'check' },
          { action: 'raise_dispute', label: 'Raise a dispute' },
          { action: 'rate', label: 'Rate the lab', icon: 'star' },
        ],
      };
    }
    case 'DISPUTED':
      return {
        tone: 'calm',
        title: 'Dispute under review',
        lines: [`${booking.dispute ? `“${booking.dispute.note}” ` : ''}Our team replies within 2 working days.`],
        buttons: [
          { action: 'download_report', label: 'Download report' },
          { action: 'rate', label: 'Rate the lab', icon: 'star' },
        ],
      };
    case 'CLOSED':
      return {
        tone: 'calm',
        title: 'Completed',
        lines: booking.dispute?.adminNote
          ? [`${booking.dispute.closedByRole === 'lab' ? 'Dispute settled by the lab' : 'Dispute closed by Lab Connect'}: “${booking.dispute.adminNote}”`]
          : booking.dispute?.closedByRole === 'lab'
            ? ['Dispute settled by the lab.']
            : [],
        buttons: [
          { action: 'download_report', label: 'Download report', variant: 'primary' },
          { action: 'rate', label: 'Rate the lab', icon: 'star' },
        ],
      };
    default:
      return { tone: 'calm', title: BOOKING_STATUS_META[booking.status].label, lines: [], buttons: [] };
  }
}

function labAction(booking: BookingDetail, now: number): Omit<NextAction, 'buttons'> & { buttons: ButtonSpec[] } {
  switch (booking.status) {
    case 'REQUESTED': {
      const left = within(booking.deadlines.labRespondBy, now);
      const unpriced = hasUnpricedLine(booking);
      return {
        tone: 'action',
        title: left ? `Reply within ${left}` : 'The time to reply has passed',
        lines: [
          `${booking.buyer.orgName} wants ${plural(booking.lines.length, 'test')} on ${samplesPhrase(booking.samples)}, arriving ${formatDate(booking.requestedDate)}.${booking.hazardClass !== 'none' ? ` Hazard: ${HAZARD_LABEL[booking.hazardClass]}.` : ''}`,
          'Accept or reject each sample. A rejected sample drops out of the price.',
          unpriced ? 'Some tests are “price on request”: type their price when you accept.' : '',
        ].filter(Boolean),
        buttons: [
          { action: 'accept', label: 'Review and accept', variant: 'primary' },
          { action: 'reject', label: 'Reject request', variant: 'danger' },
        ],
      };
    }
    case 'COUNTERED': {
      const left = within(booking.counter?.respondBy ?? booking.deadlines.counterRespondBy, now);
      return {
        tone: 'calm',
        title: 'Waiting for the buyer',
        lines: [
          `You proposed changes${booking.counter?.proposedDate ? ` (${formatDate(booking.counter.proposedDate)})` : ''}. ${left ? `The buyer has ${left} to reply.` : 'The buyer’s time to reply has passed.'}`,
        ],
        buttons: [],
      };
    }
    case 'ACCEPTED':
      return {
        tone: 'calm',
        title: 'Waiting for payment',
        lines: [`The buyer pays by ${formatDateTime(booking.deadlines.payBy)}. You’ll see “Payment received” here.`],
        buttons: [],
      };
    case 'PAID':
    case 'SHIPPED':
    case 'AWAITING_DROP':
      return {
        tone: 'calm',
        title: 'Payment received',
        lines: [
          `The buyer is sending ${samplesPhrase(liveSamples(booking))}${dispatchPhrase(booking)}. Check them in under Sample intake when they arrive.`,
        ],
        buttons: [
          { action: 'check_in', label: 'Check in samples', variant: 'primary', icon: 'box' },
          { action: 'lab_cancel', label: 'Cancel and refund buyer', variant: 'danger' },
        ],
      };
    case 'DEVIATION_PENDING':
      return {
        tone: 'calm',
        title: 'Waiting for the buyer’s consent',
        lines: [...deviationLines(booking), 'The buyer has been asked to agree to the deviation.'],
        buttons: [],
      };
    case 'IN_TESTING': {
      const testing = booking.samples.filter((sample) => sample.status === 'in_testing').length;
      const released = booking.samples.filter((sample) => sample.status === 'released').length;
      return {
        tone: 'action',
        title: testing === 1 && !released ? 'Upload the report' : 'Upload the reports',
        lines: [
          `${booking.deadlines.reportDueDate ? `Reports due by ${formatDate(booking.deadlines.reportDueDate)}. ` : ''}Upload one signed PDF with its ULR for each sample, then release them to the buyer.`,
          released ? `${released} of ${released + testing} samples released.` : '',
        ].filter(Boolean),
        buttons: [{ action: 'upload_report', label: 'Upload or release reports', variant: 'primary', icon: 'flask' }],
      };
    }
    case 'RELEASED':
    case 'CLOSED': {
      const report = currentReport(booking);
      return {
        tone: 'calm',
        title: 'Report released',
        lines: [report ? `ULR ${report.ulr}, version ${report.version}.` : ''].filter(Boolean),
        buttons: [
          { action: 'download_report', label: 'View report' },
          { action: 'amend_report', label: 'Issue amendment' },
        ],
      };
    }
    case 'DISPUTED':
      return {
        tone: 'action',
        title: 'Buyer raised a dispute',
        lines: [
          `${booking.dispute ? `“${booking.dispute.note}” (${DISPUTE_REASON_LABEL[booking.dispute.reason]}) ` : ''}Clarify it for the buyer, issue an amendment, or settle it yourself.`,
        ],
        buttons: [
          { action: 'download_report', label: 'View report' },
          { action: 'clarify_dispute', label: 'Clarify' },
          { action: 'amend_report', label: 'Issue amendment' },
          { action: 'settle_dispute', label: 'Settle dispute', variant: 'primary' },
        ],
      };
    default:
      return { tone: 'calm', title: BOOKING_STATUS_META[booking.status].label, lines: [], buttons: [] };
  }
}

function adminAction(booking: BookingDetail): Omit<NextAction, 'buttons'> & { buttons: ButtonSpec[] } {
  const disputed = booking.status === 'DISPUTED';
  return {
    tone: disputed || booking.flags.length > 0 || booking.refund?.status === 'pending' ? 'action' : 'calm',
    title: disputed ? 'Dispute to resolve' : 'Admin controls',
    lines: [
      disputed && booking.dispute
        ? `“${booking.dispute.note}” (${DISPUTE_REASON_LABEL[booking.dispute.reason]})`
        : booking.refund?.status === 'pending'
          ? `Refund of ${formatINR(booking.refund.amountPaise)} is pending.`
          : 'Overrides are logged with your name.',
    ],
    buttons: [
      { action: 'close_dispute', label: 'Close dispute', variant: 'primary' },
      { action: 'process_refund', label: 'Process refund', variant: 'primary' },
      { action: 'clear_flags', label: 'Mark flag resolved' },
      { action: 'admin_cancel', label: 'Cancel with full refund', variant: 'danger' },
    ],
  };
}

/** The next-action box for `role` looking at `booking` at time `now` (milliseconds). */
export function nextAction(booking: BookingDetail, role: Role, now: number): NextAction {
  const raw = isExitStatus(booking.status)
    ? exitAction(booking, role)
    : role === 'buyer'
      ? buyerAction(booking, now)
      : role === 'lab'
        ? labAction(booking, now)
        : adminAction(booking);
  const allowed = new Set<BookingAction>(booking.allowedActions);
  const buttons = raw.buttons.filter((button) => {
    const required = REQUIRED_ACTION[button.action];
    return required === null || allowed.has(required);
  });
  return { ...raw, buttons };
}

/** The second line of a booking row: what happens next, as `role` sees it. */
export function nextLine(item: BookingListItem, role: Role, now: number): string {
  const { deadlines } = item;
  switch (item.status) {
    case 'REQUESTED': {
      const left = within(deadlines.labRespondBy, now);
      if (!left) return 'Reply time has passed';
      return role === 'lab' ? `Reply within ${left}` : `Lab replies within ${left}`;
    }
    case 'COUNTERED': {
      if (role !== 'buyer') return 'Waiting for buyer';
      return `Answer the proposal (${timeLeft(deadlines.counterRespondBy, now)})`;
    }
    case 'ACCEPTED':
      return role === 'buyer' ? `Pay by ${formatDateTime(deadlines.payBy)}` : `Payment due ${formatDateTime(deadlines.payBy)}`;
    case 'PAID':
    {
      const many = item.samples.filter((sample) => sample.status === 'accepted').length > 1;
      return role === 'buyer'
        ? `Send the ${many ? 'samples' : 'sample'} by ${formatDate(item.requestedDate)}`
        : `${many ? 'Samples' : 'Sample'} due ${formatDate(item.requestedDate)}`;
    }
    case 'SHIPPED':
      return `${[item.dispatch?.courierName, item.dispatch?.awbNo].filter(Boolean).join(' ') || 'Courier'}, due ${formatDate(item.dispatch?.expectedArrival ?? item.requestedDate)}`;
    case 'AWAITING_DROP':
      return `Drop-off on ${formatDate(item.dispatch?.expectedArrival ?? item.requestedDate)}`;
    case 'DEVIATION_PENDING':
      return 'Intake deviation needs buyer consent';
    case 'IN_TESTING':
      return deadlines.reportDueDate ? `Report expected by ${formatDate(deadlines.reportDueDate)}` : 'Testing in progress';
    case 'RELEASED':
      return item.reports[0] ? `ULR ${item.reports[0].ulr}` : 'Report released';
    case 'DISPUTED':
      return 'Lab Connect is reviewing the dispute';
    case 'CLOSED':
      return item.reports[0] ? `ULR ${item.reports[0].ulr}` : 'Closed';
    default:
      return item.refund ? `Refund ${formatINR(item.refund.amountPaise)} ${item.refund.status}` : 'No payment taken';
  }
}

/**
 * When each stage of the progress track was reached, in track order, read from the booking's
 * events. A stage not reached yet is null.
 */
export function stageTimes(booking: Pick<BookingDetail, 'createdAt' | 'events' | 'intake'>): (string | null)[] {
  const reached = (...statuses: string[]) =>
    booking.events.find((event) => event.toStatus !== null && statuses.includes(event.toStatus))?.createdAt ?? null;
  const atLab = booking.intake?.checkedAt ?? null;
  return [
    booking.createdAt,
    reached('ACCEPTED'),
    reached('PAID'),
    reached('SHIPPED', 'AWAITING_DROP'),
    atLab,
    reached('IN_TESTING') ?? atLab,
    reached('RELEASED'),
  ];
}
