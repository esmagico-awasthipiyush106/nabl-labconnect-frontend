// GENERATED FILE. Do not edit.
// Source: nabl-labconnect-backend/src/contract. Change it there, then run `pnpm contract:sync`.

/**
 * Enums shared by the API, the database schema and the web app.
 * The Prisma schema must use exactly these values. Change them here first.
 */

/**
 * Platform roles. `buyer` and `lab` are organisation-scoped; the two administrator
 * tiers are QCI / MSME staff with no organisation (`orgId` null). Section 9.1–9.2
 * split the former single `admin` role into:
 *   - `qci_super_admin`: overall platform control — user & role management, settings,
 *     finances and lab accreditation. Existing `admin` users migrate here.
 *   - `msme_admin`: an oversight tier — monitors bookings & disputes and may act on
 *     them (cancel, clear flags, close), but not finances, settings, lab
 *     accreditation or user management.
 * Super Admin's reach is a superset of MSME Admin's. On a booking's timeline both
 * tiers act as the `admin` actor (see `TRANSITION_ACTORS`).
 */
export const ROLES = ['buyer', 'lab', 'qci_super_admin', 'msme_admin'] as const;
export type Role = (typeof ROLES)[number];

/** The two administrator tiers (section 9). Both have no organisation. */
export const ADMIN_ROLES = ['qci_super_admin', 'msme_admin'] as const satisfies readonly Role[];
export type AdminRole = (typeof ADMIN_ROLES)[number];

/** Whether a role is one of the administrator tiers. */
export function isAdminRole(role: Role): role is AdminRole {
  return role === 'qci_super_admin' || role === 'msme_admin';
}

/**
 * The perspective a booking is shown — and its allowed actions, pricing and list
 * views computed — from. Both administrator tiers collapse to `admin`: those rules
 * are identical for either (section 9). Mirrors `TRANSITION_ACTORS` without `system`.
 */
export type BookingViewer = 'buyer' | 'lab' | 'admin';

/** How a role sees a booking: both administrator tiers view it as `admin`. */
export function viewerOf(role: Role): BookingViewer {
  return isAdminRole(role) ? 'admin' : role;
}

export const ORG_TYPES = ['buyer', 'lab'] as const;
export type OrgType = (typeof ORG_TYPES)[number];

export const USER_STATUSES = ['active', 'invited', 'disabled'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const LAB_APPLICATION_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type LabApplicationStatus = (typeof LAB_APPLICATION_STATUSES)[number];

export const ACCREDITATION_STATUSES = ['active', 'suspended', 'withdrawn'] as const;
export type AccreditationStatus = (typeof ACCREDITATION_STATUSES)[number];

/**
 * Added by the contract. Why a lab is listed but cannot be booked (DIAGRAMS section 8).
 * A lab is bookable when this list is empty.
 */
export const BOOKABILITY_ISSUES = [
  'no_priced_test',
  'certificate_expired',
  'accreditation_not_active',
  'not_accepting_bookings',
] as const;
export type BookabilityIssue = (typeof BOOKABILITY_ISSUES)[number];

/** Working states first, then the five exits. */
export const BOOKING_STATUSES = [
  'REQUESTED',
  'COUNTERED',
  'ACCEPTED',
  'PAID',
  'SHIPPED',
  'AWAITING_DROP',
  'DEVIATION_PENDING',
  'IN_TESTING',
  'RELEASED',
  'DISPUTED',
  'CLOSED',
  'REJECTED',
  'EXPIRED',
  'WITHDRAWN',
  'CANCELLED',
  'INTAKE_REJECTED',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_EXIT_STATUSES = [
  'REJECTED',
  'EXPIRED',
  'WITHDRAWN',
  'CANCELLED',
  'INTAKE_REJECTED',
] as const satisfies readonly BookingStatus[];

export const HAZARD_CLASSES = ['none', 'flammable', 'corrosive', 'toxic', 'other'] as const;
export type HazardClass = (typeof HAZARD_CLASSES)[number];

export const DISPATCH_MODES = ['in_person', 'courier'] as const;
export type DispatchMode = (typeof DISPATCH_MODES)[number];

export const COUNTER_STATUSES = ['pending', 'accepted', 'declined', 'expired'] as const;
export type CounterStatus = (typeof COUNTER_STATUSES)[number];

/**
 * Where one sample of a booking stands:
 * - `requested`: waiting for the lab's review
 * - `accepted` / `rejected`: the lab's decision at review (a rejected sample is not paid for)
 * - `deviation`: checked in with a deviation, waiting for the buyer's consent
 * - `in_testing`: checked in, or the deviation consented to
 * - `intake_rejected`: rejected at intake or its deviation declined; refunded in full
 * - `released`: its report is released
 * - `cancelled`: the booking ended before the sample was tested
 */
export const SAMPLE_STATUSES = ['requested', 'accepted', 'rejected', 'deviation', 'in_testing', 'intake_rejected', 'released', 'cancelled'] as const;
export type SampleStatus = (typeof SAMPLE_STATUSES)[number];

export const INTAKE_OUTCOMES = ['accepted', 'deviation', 'rejected'] as const;
export type IntakeOutcome = (typeof INTAKE_OUTCOMES)[number];

/** Keys of the intake checklist; each is true when the check passed. */
export const INTAKE_CHECKS = ['seal', 'quantity', 'container', 'legible', 'condition'] as const;
export type IntakeCheck = (typeof INTAKE_CHECKS)[number];

export const REJECT_REASONS = [
  'no_capacity',
  'not_applicable',
  'insufficient_info',
  'hazardous',
  'equipment_down',
  'other',
] as const;
export type RejectReason = (typeof REJECT_REASONS)[number];

export const CANCELLED_BY = ['buyer', 'lab', 'admin', 'system'] as const;
export type CancelledBy = (typeof CANCELLED_BY)[number];

export const BOOKING_FLAGS = ['not_dispatched', 'not_arrived', 'accreditation'] as const;
export type BookingFlag = (typeof BOOKING_FLAGS)[number];

/**
 * `draft` (added by the contract): uploaded by the lab but not yet released, so
 * invisible to the buyer and to the verify page. Release turns every draft of the
 * booking into `released`.
 */
export const REPORT_STATUSES = ['released', 'superseded', 'draft'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const ATTACHMENT_KINDS = [
  'application_form',
  'application_doc',
  'request_form_template',
  'test_request_form',
  'booking_doc',
  'intake_photo',
] as const;
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

/**
 * Added by the contract. Every kind `POST /files` accepts: the attachment kinds plus
 * two files that are not attachments of an application, lab, booking or intake:
 * a report PDF (becomes `reports.pdf_key`) and the platform's lab application
 * template (becomes the `lab_application_template_key` setting).
 */
export const FILE_KINDS = [...ATTACHMENT_KINDS, 'report_pdf', 'lab_application_template'] as const;
export type FileKind = (typeof FILE_KINDS)[number];

export const ATTACHMENT_OWNER_TYPES = ['lab_application', 'lab_site', 'scope_line', 'booking', 'intake'] as const;
export type AttachmentOwnerType = (typeof ATTACHMENT_OWNER_TYPES)[number];

/**
 * What a lab's buyers fill in with a booking for a test (configured per test under Edit Test):
 * the lab's PDF request form (downloaded, filled and re-uploaded), its online form, or either one
 * (`both`). `pdf` is the default.
 */
export const REQUEST_FORM_MODES = ['pdf', 'form', 'both'] as const;
export type RequestFormMode = (typeof REQUEST_FORM_MODES)[number];

/**
 * What an auto-saved draft is of: a buyer's booking form for one lab
 * (`booking_request`), or a lab's unsaved request form settings (`request_form_settings`).
 */
export const DRAFT_KINDS = ['booking_request', 'request_form_settings'] as const;
export type DraftKind = (typeof DRAFT_KINDS)[number];

/** Question types of a lab's online request form. */
export const FORM_FIELD_TYPES = ['short_text', 'long_text', 'number', 'date', 'select', 'radio', 'checkboxes'] as const;
export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

export const PAYMENT_METHODS = ['upi', 'card', 'netbanking', 'neft_rtgs'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['created', 'captured', 'failed'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const WEBHOOK_EVENT_STATUSES = ['received', 'processed', 'ignored'] as const;
export type WebhookEventStatus = (typeof WEBHOOK_EVENT_STATUSES)[number];

export const LEDGER_ACCOUNTS = ['lab_pending', 'lab_available', 'platform', 'tax'] as const;
export type LedgerAccount = (typeof LEDGER_ACCOUNTS)[number];

export const LEDGER_ENTRY_TYPES = [
  'payment',
  'completion_release',
  'commission',
  'refund',
  'payout',
] as const;
export type LedgerEntryType = (typeof LEDGER_ENTRY_TYPES)[number];

export const PAYOUT_STATUSES = ['processing', 'paid', 'failed'] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

export const REFUND_STATUSES = ['pending', 'processed'] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

/**
 * Added by the contract. The four rows of the refund table in PLAN A5, plus
 * `unapplied_payment`. Stored in `refunds.reason`. `intake_rejected` covers both
 * "rejected at intake" and "deviation declined". `unapplied_payment` is a
 * captured payment the booking could not take (a second payment for a booking
 * that is already paid, or a payment that arrived after the booking was
 * cancelled or expired): it is always returned in full.
 */
export const REFUND_TRIGGERS = ['buyer_cancel', 'lab_cancel', 'intake_rejected', 'admin_cancel', 'unapplied_payment'] as const;
export type RefundTrigger = (typeof REFUND_TRIGGERS)[number];

export const INVOICE_TYPES = ['proforma', 'lab_tax', 'platform_fee'] as const;
export type InvoiceType = (typeof INVOICE_TYPES)[number];

export const DISPUTE_STATUSES = ['open', 'closed'] as const;
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];

/**
 * Why a buyer disputes a released report (proposal section 6.1). `wrong_sample_tested`
 * was retired in favour of `wrong_test_performed`; `sample_details_incorrect` and
 * `missing_test` are new. Existing `wrong_sample_tested` rows are migrated to
 * `wrong_test_performed`.
 */
export const DISPUTE_REASONS = [
  'result_looks_wrong',
  'sample_details_incorrect',
  'missing_test',
  'wrong_test_performed',
  'other',
] as const;
export type DisputeReason = (typeof DISPUTE_REASONS)[number];

export const NOTIFICATION_CHANNELS = ['in_app', 'email', 'sms', 'whatsapp'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const OUTBOX_STATUSES = ['pending', 'done', 'failed'] as const;
export type OutboxStatus = (typeof OUTBOX_STATUSES)[number];


/** Keys stored in platform_settings. Rates are basis points (1800 = 18%). */
export const SETTING_KEYS = [
  'gst_rate_bps',
  'platform_fee_rate_bps',
  'commission_rate_bps',
  'cancellation_fee_rate_bps',
  'intake_handling_fee_rate_bps',
  'lab_response_working_hours',
  'counter_response_hours',
  'payment_window_hours',
  'dispute_window_days',
  'not_dispatched_flag_days',
  'not_arrived_flag_working_days',
  'slot_hold_minutes',
  'sweep_interval_minutes',
  'lab_application_template_key',
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export const DEFAULT_SETTINGS: Record<Exclude<SettingKey, 'lab_application_template_key'>, number> = {
  gst_rate_bps: 1800,
  platform_fee_rate_bps: 300,
  commission_rate_bps: 800,
  cancellation_fee_rate_bps: 1000,
  intake_handling_fee_rate_bps: 1000,
  lab_response_working_hours: 4,
  counter_response_hours: 24,
  payment_window_hours: 48,
  dispute_window_days: 15,
  not_dispatched_flag_days: 3,
  not_arrived_flag_working_days: 2,
  slot_hold_minutes: 15,
  sweep_interval_minutes: 5,
};
