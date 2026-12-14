// GENERATED FILE. Do not edit.
// Source: nabl-labconnect-backend/src/contract. Change it there, then run `pnpm contract:sync`.

/**
 * Admin: the overview, all bookings, labs, refunds, the platform ledger,
 * settings and the audit log. Lab applications are in `lab-application.ts` and
 * disputes in `dispute.ts`.
 *
 * Every admin action outside a booking (approve, suspend, settings, refund)
 * writes an `audit_log` row; actions on a booking write a `booking_events` row.
 */
import { z } from 'zod';
import { bookingListItemSchema } from './booking';
import {
  accreditationStatusSchema,
  bookingCodeSchema,
  bookingFlagSchema,
  bookingRefSchema,
  bpsSchema,
  csvEnumSchema,
  dateSchema,
  emailSchema,
  idSchema,
  ledgerAccountSchema,
  ledgerEntryTypeSchema,
  longTextSchema,
  notificationChannelSchema,
  orgTypeSchema,
  pageQuerySchema,
  paginated,
  paiseSchema,
  phoneSchema,
  queryBooleanSchema,
  refundStatusSchema,
  refundTriggerSchema,
  roleSchema,
  shortTextSchema,
  timestampSchema,
  userStatusSchema,
} from './common';
import { ADMIN_ROLES, BOOKING_STATUSES, type SettingKey } from './enums';
import { labBasicsSchema } from './lab-application';
import { ledgerEntrySchema } from './lab-money';
import { bookabilityIssueSchema, labBankAccountSchema } from './lab-profile';

/* ---------- overview ---------- */

/** `GET /admin/overview` response: the operations dashboard. */
export const adminOverviewSchema = z.object({
  counts: z.object({
    /** `REQUESTED` and `COUNTERED`. */
    awaitingReply: z.int().min(0),
    /** `ACCEPTED`. */
    awaitingPayment: z.int().min(0),
    /** `PAID`, `SHIPPED`, `AWAITING_DROP`, `DEVIATION_PENDING`. */
    sampleOnItsWay: z.int().min(0),
    /** `IN_TESTING`. */
    inTesting: z.int().min(0),
    /** `RELEASED`, `DISPUTED`, `CLOSED`. */
    reportsReleased: z.int().min(0),
    /** Bookings that are disputed or carry a flag. */
    exceptions: z.int().min(0),
    pendingLabApplications: z.int().min(0),
    pendingRefunds: z.int().min(0),
    openDisputes: z.int().min(0),
  }),
  /** Up to 20 disputed or flagged bookings, last changed first. */
  exceptions: z.array(bookingListItemSchema),
  /** Open requests by reply deadline, soonest first (up to 20). */
  replyTimers: z.array(
    z.object({
      bookingId: idSchema,
      bookingCode: bookingCodeSchema,
      labName: z.string(),
      labRespondBy: timestampSchema,
    }),
  ),
  /** The latest 10 booking events across the platform. */
  recentActivity: z.array(
    z.object({
      bookingId: idSchema,
      bookingCode: bookingCodeSchema,
      text: z.string(),
      actorName: z.string(),
      createdAt: timestampSchema,
    }),
  ),
});
export type AdminOverview = z.infer<typeof adminOverviewSchema>;

/* ---------- bookings ---------- */

/** `GET /admin/bookings` query. Last changed first. The response is the same envelope as `GET /bookings`. */
export const listAdminBookingsQuerySchema = pageQuerySchema.extend({
  /** Matches booking code, item, batch, buyer and lab name. */
  q: z.string().trim().max(200).optional(),
  status: csvEnumSchema(BOOKING_STATUSES).optional(),
  /** Only bookings with (or without) any flag. */
  flagged: queryBooleanSchema.optional(),
  labSiteId: idSchema.optional(),
  buyerOrgId: idSchema.optional(),
});
export type ListAdminBookingsQuery = z.infer<typeof listAdminBookingsQuerySchema>;

/**
 * `POST /admin/bookings/:id/cancel`: cancels a booking in `PAID`, `SHIPPED`,
 * `AWAITING_DROP`, `DEVIATION_PENDING` or `IN_TESTING` with a full refund.
 * Responds with the booking detail.
 */
export const adminCancelBookingBodySchema = z.object({
  reason: longTextSchema,
});
export type AdminCancelBookingBody = z.infer<typeof adminCancelBookingBodySchema>;

/**
 * `POST /admin/bookings/:id/clear-flags`: marks flags resolved. Without `flags`
 * every flag on the booking is cleared. Responds with the booking detail.
 */
export const clearFlagsBodySchema = z.object({
  flags: z.array(bookingFlagSchema).min(1).optional(),
  note: longTextSchema.optional(),
});
export type ClearFlagsBody = z.infer<typeof clearFlagsBodySchema>;

/* ---------- labs ---------- */

/** A lab in the admin's list. */
export const adminLabSchema = z.object({
  id: idSchema,
  orgId: idSchema,
  name: z.string(),
  city: z.string(),
  nablCertNo: z.string(),
  validFrom: dateSchema,
  validTo: dateSchema,
  accreditationStatus: accreditationStatusSchema,
  /** Approved accreditation extension: the lab stays bookable until this date past cert expiry; `null` when none (NABL §2). */
  extensionValidTo: dateSchema.nullable(),
  /** The admin's note for the extension, e.g. the NABL reference; `null` when none. */
  extensionNote: z.string().nullable(),
  acceptingBookings: z.boolean(),
  bookable: z.boolean(),
  bookabilityIssues: z.array(bookabilityIssueSchema),
  ratingAvg: z.number().nullable(),
  ratingCount: z.int().min(0),
  /** The lab's one user. */
  contactName: z.string(),
  contactEmail: z.string(),
  contactPhone: z.string().nullable(),
  /** Bookings that are not an exit and not `CLOSED`. */
  openBookingCount: z.int().min(0),
  /** The lab's payout account, masked, with its `verified` mark. `null` until the lab adds one. */
  bankAccount: labBankAccountSchema.nullable(),
  createdAt: timestampSchema,
});
export type AdminLab = z.infer<typeof adminLabSchema>;

/** `GET /admin/labs` query. By name. */
export const listAdminLabsQuerySchema = pageQuerySchema.extend({
  /** Matches name, city and certificate number. */
  q: z.string().trim().max(200).optional(),
  accreditationStatus: accreditationStatusSchema.optional(),
  bookable: queryBooleanSchema.optional(),
});
export type ListAdminLabsQuery = z.infer<typeof listAdminLabsQuerySchema>;

export const adminLabListSchema = paginated(adminLabSchema);
export type AdminLabList = z.infer<typeof adminLabListSchema>;

/**
 * `POST /admin/labs`: the admin creates a lab directly, with the same basic
 * fields as an application but no PDF. Creates the organisation, the site and
 * the lab user (`active`), and emails the onboarding email with a link to sign in.
 */
export const createAdminLabBodySchema = labBasicsSchema;
export type CreateAdminLabBody = z.infer<typeof createAdminLabBodySchema>;

/**
 * `POST /admin/labs/:id/suspend`: sets the accreditation status to `suspended`
 * and applies the spec's edge case E1 to the lab's open bookings, in the same
 * transaction:
 *
 * - `REQUESTED` and `COUNTERED`: rejected (reason `other`, with the suspension
 *   in the note); the buyer is told to choose another lab;
 * - `ACCEPTED` (not paid): cancelled by the system, nothing to refund;
 * - paid and not yet released (`PAID`, `SHIPPED`, `AWAITING_DROP`,
 *   `DEVIATION_PENDING`, `IN_TESTING`): the `accreditation` flag, and the buyer
 *   is told it may continue without the NABL mark or ask for a full refund
 *   (the admin then cancels with `POST /admin/bookings/:id/cancel`);
 * - `RELEASED`, `DISPUTED`, `CLOSED` and exits: unchanged.
 *
 * The lab stops being bookable. Already suspended is `LAB_ALREADY_SUSPENDED`.
 * `POST /admin/labs/:id/restore` sets a suspended lab back to `active`
 * (an active lab is answered unchanged, a withdrawn one is
 * `INVALID_STATE_TRANSITION`); it does not clear flags and does not bring
 * back the requests the suspension rejected.
 */
export const suspendLabBodySchema = z.object({
  reason: longTextSchema,
});
export type SuspendLabBody = z.infer<typeof suspendLabBodySchema>;

/**
 * `POST /admin/labs/:id/bank-account/verify`: the admin marks the lab's bank
 * account verified after checking it (payouts need a verified account), or
 * takes the mark away with `verified: false`. `:id` is the lab site. The lab
 * replacing its account clears the mark again. A lab without a bank account is
 * `NOT_FOUND`.
 */
export const verifyLabBankAccountBodySchema = z.object({
  verified: z.boolean().default(true),
});
export type VerifyLabBankAccountBody = z.infer<typeof verifyLabBankAccountBodySchema>;

/**
 * `POST /admin/labs/:id/accreditation-extension`: the admin grants (or updates) an accreditation
 * extension so the lab stays listed and bookable past its certificate expiry. `validTo: null` clears
 * the extension. The extension date must be after the certificate's `validTo` (`VALIDATION_FAILED`).
 */
export const grantLabExtensionBodySchema = z.object({
  /** Last day the extension covers, after the certificate expiry; `null` clears the extension. */
  validTo: dateSchema.nullable(),
  /** A short note for the admin's records, e.g. the NABL reference. */
  note: longTextSchema.nullable().default(null),
});
export type GrantLabExtensionBody = z.infer<typeof grantLabExtensionBodySchema>;

/* ---------- refunds ---------- */

/** A refund in the admin's list. */
export const adminRefundSchema = z.object({
  id: idSchema,
  booking: bookingRefSchema,
  buyerOrgName: z.string(),
  labName: z.string(),
  /** The rule that created it. */
  trigger: refundTriggerSchema,
  /** The cancel or rejection reason typed by whoever caused it. */
  note: z.string().nullable(),
  amountPaise: paiseSchema,
  feeWithheldPaise: paiseSchema,
  status: refundStatusSchema,
  /** The gateway's refund reference once processed. */
  gatewayRef: z.string().nullable(),
  processedByName: z.string().nullable(),
  createdAt: timestampSchema,
  processedAt: timestampSchema.nullable(),
});
export type AdminRefund = z.infer<typeof adminRefundSchema>;

/** `GET /admin/refunds` query. Pending first, oldest first. */
export const listRefundsQuerySchema = pageQuerySchema.extend({
  status: refundStatusSchema.optional(),
});
export type ListRefundsQuery = z.infer<typeof listRefundsQuerySchema>;

export const adminRefundListSchema = paginated(adminRefundSchema);
export type AdminRefundList = z.infer<typeof adminRefundListSchema>;

/* ---------- ledger ---------- */

/** A ledger line in the admin's view: the lab's view plus whose lab it belongs to. */
export const adminLedgerEntrySchema = ledgerEntrySchema.extend({
  labSiteId: idSchema.nullable(),
  labName: z.string().nullable(),
});
export type AdminLedgerEntry = z.infer<typeof adminLedgerEntrySchema>;

/** `GET /admin/ledger` query. Newest first. */
export const listAdminLedgerQuerySchema = pageQuerySchema.extend({
  account: ledgerAccountSchema.optional(),
  type: ledgerEntryTypeSchema.optional(),
  labSiteId: idSchema.optional(),
  bookingId: idSchema.optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type ListAdminLedgerQuery = z.infer<typeof listAdminLedgerQuerySchema>;

/**
 * `GET /admin/ledger` response: the list envelope plus platform-wide totals for
 * the stat tiles. The totals ignore the filters and paging.
 */
export const adminLedgerSchema = paginated(adminLedgerEntrySchema).extend({
  summary: z.object({
    /** All captured payments. */
    collectedPaise: paiseSchema,
    /** Balance of `lab_pending` across labs: held until reports are released. */
    labPendingPaise: paiseSchema,
    /** Balance of `lab_available` across labs: released, not yet disbursed. */
    labAvailablePaise: paiseSchema,
    /** Payouts that are `processing` or `paid`. */
    paidOutPaise: paiseSchema,
    /** Refunds already processed. */
    refundedPaise: paiseSchema,
    /** Refunds waiting to be processed. */
    refundPendingPaise: paiseSchema,
    /** Balance of the `platform` account: fees and commission, less refunds. */
    platformRevenuePaise: paiseSchema,
    /** Balance of the `tax` account: GST on the platform fee. */
    taxPaise: paiseSchema,
  }),
});
export type AdminLedger = z.infer<typeof adminLedgerSchema>;

/* ---------- settings ---------- */

/**
 * `GET /admin/settings` response and `PUT /admin/settings` body: every platform
 * setting. PUT replaces all of them. Rates may be 0. New values apply to
 * bookings requested afterwards; existing bookings keep the rates they copied.
 */
export const settingsSchema = z.object({
  gstRateBps: bpsSchema,
  platformFeeRateBps: bpsSchema,
  commissionRateBps: bpsSchema,
  cancellationFeeRateBps: bpsSchema,
  intakeHandlingFeeRateBps: bpsSchema,
  labResponseWorkingHours: z.int().min(1).max(72),
  counterResponseHours: z.int().min(1).max(168),
  paymentWindowHours: z.int().min(1).max(168),
  disputeWindowDays: z.int().min(1).max(90),
  notDispatchedFlagDays: z.int().min(1).max(30),
  notArrivedFlagWorkingDays: z.int().min(1).max(30),
  slotHoldMinutes: z.int().min(1).max(120),
  sweepIntervalMinutes: z.int().min(1).max(60),
  /**
   * The lab application PDF template: an upload of kind
   * `lab_application_template`. `null` when none is set.
   */
  labApplicationTemplateFileId: idSchema.nullable(),
});
export type Settings = z.infer<typeof settingsSchema>;

/** Which field of `settingsSchema` holds each `platform_settings` key. */
export const SETTING_FIELDS = {
  gst_rate_bps: 'gstRateBps',
  platform_fee_rate_bps: 'platformFeeRateBps',
  commission_rate_bps: 'commissionRateBps',
  cancellation_fee_rate_bps: 'cancellationFeeRateBps',
  intake_handling_fee_rate_bps: 'intakeHandlingFeeRateBps',
  lab_response_working_hours: 'labResponseWorkingHours',
  counter_response_hours: 'counterResponseHours',
  payment_window_hours: 'paymentWindowHours',
  dispute_window_days: 'disputeWindowDays',
  not_dispatched_flag_days: 'notDispatchedFlagDays',
  not_arrived_flag_working_days: 'notArrivedFlagWorkingDays',
  slot_hold_minutes: 'slotHoldMinutes',
  sweep_interval_minutes: 'sweepIntervalMinutes',
  lab_application_template_key: 'labApplicationTemplateFileId',
} as const satisfies Record<SettingKey, keyof Settings>;

/* ---------- audit log ---------- */

export const auditLogEntrySchema = z.object({
  id: idSchema,
  actorId: idSchema,
  actorName: z.string(),
  actorRole: roleSchema,
  /** Dotted verb, e.g. `lab_application.approve`, `lab.suspend`, `settings.update`, `refund.process`. */
  action: z.string(),
  /** The table the target lives in, e.g. `lab_sites`. */
  targetType: z.string(),
  targetId: z.string().nullable(),
  /** The changed fields before the action; `null` for a creation. */
  before: z.record(z.string(), z.unknown()).nullable(),
  /** The changed fields after the action. */
  after: z.record(z.string(), z.unknown()).nullable(),
  createdAt: timestampSchema,
});
export type AuditLogEntry = z.infer<typeof auditLogEntrySchema>;

/** `GET /admin/audit-log` query. Newest first. */
export const listAuditLogQuerySchema = pageQuerySchema.extend({
  actorId: idSchema.optional(),
  action: z.string().trim().min(1).max(100).optional(),
  targetType: z.string().trim().min(1).max(100).optional(),
  targetId: z.string().trim().min(1).max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type ListAuditLogQuery = z.infer<typeof listAuditLogQuerySchema>;

export const auditLogSchema = paginated(auditLogEntrySchema);
export type AuditLog = z.infer<typeof auditLogSchema>;

/* ---------- section 9.3: user management (Super Admin) ---------- */

/** Only the administrator tiers can be assigned through the console; a buyer or lab
 * role stays bound to its organisation, so those users are managed by status only. */
export const adminRoleSchema = z.enum(ADMIN_ROLES);

/** `GET /admin/users` query: search by name or email, filter by role and status. */
export const listAdminUsersQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().max(200).optional(),
  role: roleSchema.optional(),
  status: userStatusSchema.optional(),
});
export type ListAdminUsersQuery = z.infer<typeof listAdminUsersQuerySchema>;

/** One user as the admin console sees it. */
export const adminUserSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  role: roleSchema,
  status: userStatusSchema,
  /** The buyer organisation's legal name or the lab site's name; null for administrators. */
  orgName: z.string().nullable(),
  /** `buyer` or `lab`; null for administrators (who have no organisation). */
  orgType: orgTypeSchema.nullable(),
  createdAt: timestampSchema,
});
export type AdminUser = z.infer<typeof adminUserSchema>;

export const adminUserListSchema = paginated(adminUserSchema);
export type AdminUserList = z.infer<typeof adminUserListSchema>;

/** `POST /admin/users`: invite a new administrator (no organisation). */
export const createAdminUserBodySchema = z.object({
  name: shortTextSchema,
  email: emailSchema,
  phone: phoneSchema.nullable().optional(),
  role: adminRoleSchema,
});
export type CreateAdminUserBody = z.infer<typeof createAdminUserBodySchema>;

/** `POST /admin/users/:id/status`: enable or disable any account. */
export const setUserStatusBodySchema = z.object({
  status: z.enum(['active', 'disabled']),
});
export type SetUserStatusBody = z.infer<typeof setUserStatusBodySchema>;

/** `POST /admin/users/:id/role`: move an administrator between tiers. */
export const setUserRoleBodySchema = z.object({
  role: adminRoleSchema,
});
export type SetUserRoleBody = z.infer<typeof setUserRoleBodySchema>;

/* ---------- section 9.4: customer–lab communication log ---------- */

/**
 * A read-only, timestamped audit of everything said and done on a booking, for an
 * administrator. It merges three sources already in the system: the booking's
 * timeline events, the dispute's own messages, and the notifications delivered to
 * each party. Nothing new is written.
 */
export const COMMS_LOG_KINDS = ['event', 'dispute', 'notification'] as const;
export const commsLogKindSchema = z.enum(COMMS_LOG_KINDS);
export type CommsLogKind = (typeof COMMS_LOG_KINDS)[number];

export const commsLogEntrySchema = z.object({
  /** A stable client key (e.g. `event:<uuid>`), not a database id: entries merge three sources. */
  id: z.string(),
  kind: commsLogKindSchema,
  /** The party who acted (`event`/`dispute`) or was notified (`notification`): a role, or `system`. */
  party: z.string(),
  /** The person's name, when known. */
  partyName: z.string().nullable(),
  /** The delivery channel of a `notification` (`in_app`/`email`/…); null for an `event` or `dispute`. */
  channel: notificationChannelSchema.nullable(),
  text: z.string(),
  at: timestampSchema,
});
export type CommsLogEntry = z.infer<typeof commsLogEntrySchema>;

/** `GET /admin/bookings/:id/comms-log` response: the booking's full communication history, oldest first. */
export const commsLogSchema = z.object({
  bookingId: idSchema,
  bookingCode: bookingCodeSchema,
  entries: z.array(commsLogEntrySchema),
});
export type CommsLog = z.infer<typeof commsLogSchema>;
