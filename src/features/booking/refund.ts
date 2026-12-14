/**
 * What a cancellation will pay back, shown before the person confirms. (A sample rejected at intake
 * or declined after a deviation is refunded in full: its own total.)
 * The amounts come from the contract's `computeRefund` (PLAN A5) with the rates stored on the
 * booking (the live rates only stand in when an older answer lacks them), so the preview equals
 * the refund the API creates.
 */
import {
  DEFAULT_SETTINGS,
  computeRefund,
  refundTriggerFor,
  viewerOf,
  type BookingStatus,
  type FeeRates,
  type RefundRates,
  type RefundTrigger,
  type Role,
} from '@/contract';
import { formatBps, formatINR } from '@/lib/format';

/** The contract's default refund rates; used until the live rates have loaded. */
export const DEFAULT_REFUND_RATES: RefundRates = {
  cancellationFeeRateBps: DEFAULT_SETTINGS.cancellation_fee_rate_bps,
  intakeHandlingFeeRateBps: DEFAULT_SETTINGS.intake_handling_fee_rate_bps,
};

export function refundRatesOf(rates: Partial<FeeRates> | null | undefined): RefundRates {
  return {
    cancellationFeeRateBps: rates?.cancellationFeeRateBps ?? DEFAULT_REFUND_RATES.cancellationFeeRateBps,
    intakeHandlingFeeRateBps: rates?.intakeHandlingFeeRateBps ?? DEFAULT_REFUND_RATES.intakeHandlingFeeRateBps,
  };
}

export interface RefundPreview {
  trigger: RefundTrigger;
  /** What the buyer paid. */
  totalPaise: number;
  /** Returned to the buyer. */
  refundPaise: number;
  /** Kept as the cancellation or intake handling fee. */
  feeWithheldPaise: number;
  feeRateBps: number;
}

interface StoredPrice {
  totalPaise: number;
  /** The booking's own fee rates, copied when it was requested. Older answers leave them out. */
  cancellationFeeRateBps?: number;
  intakeHandlingFeeRateBps?: number;
}

interface Payable {
  status: BookingStatus;
  price: StoredPrice;
  /** The captured payment; nothing is refunded without one. */
  payment: unknown;
}

function preview(trigger: RefundTrigger, totalPaise: number, rates: RefundRates): RefundPreview {
  const result = computeRefund(trigger, { totalPaise }, rates);
  return {
    trigger,
    totalPaise,
    refundPaise: result.refundPaise,
    feeWithheldPaise: result.feeWithheldPaise,
    feeRateBps: result.feeRateBps,
  };
}

/** The booking's own refund rates where it has them; the live rates otherwise. */
export function bookingRefundRates(price: StoredPrice, live: RefundRates): RefundRates {
  return {
    cancellationFeeRateBps: price.cancellationFeeRateBps ?? live.cancellationFeeRateBps,
    intakeHandlingFeeRateBps: price.intakeHandlingFeeRateBps ?? live.intakeHandlingFeeRateBps,
  };
}

/**
 * The refund `role` causes by cancelling now: the transition table names the rule
 * (buyer from `PAID` keeps the cancellation fee; the lab always refunds in full). Null when the
 * cancellation moves no money (before payment) or the role may not cancel in this status.
 */
export function cancelRefundPreview(booking: Payable, role: Role, rates: RefundRates): RefundPreview | null {
  if (!booking.payment) return null;
  const trigger = refundTriggerFor(booking.status, 'cancel', viewerOf(role));
  return trigger ? preview(trigger, booking.price.totalPaise, bookingRefundRates(booking.price, rates)) : null;
}

const FEE_NAME: Record<RefundTrigger, string> = {
  buyer_cancel: 'cancellation fee',
  intake_rejected: 'intake handling fee',
  lab_cancel: 'fee',
  admin_cancel: 'fee',
  unapplied_payment: 'fee',
};

/**
 * One sentence about the refund, written for the person who receives it ("you") or for the lab
 * ("the buyer"): "You get ₹1,060 back: the ₹1,180 you paid less the 10% cancellation fee (₹118)."
 */
export function refundSentence(refund: RefundPreview, audience: 'buyer' | 'lab'): string {
  const who = audience === 'buyer' ? 'You get' : 'The buyer gets';
  const paid = audience === 'buyer' ? 'you paid' : 'they paid';
  if (refund.feeWithheldPaise === 0) {
    return `${who} a full refund of ${formatINR(refund.refundPaise)}.`;
  }
  return `${who} ${formatINR(refund.refundPaise)} back: the ${formatINR(refund.totalPaise)} ${paid} less the ${formatBps(refund.feeRateBps)} ${FEE_NAME[refund.trigger]} (${formatINR(refund.feeWithheldPaise)}).`;
}
