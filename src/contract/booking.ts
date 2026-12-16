// GENERATED FILE. Do not edit.
// Source: nabl-labconnect-backend/src/contract. Change it there, then run `pnpm contract:sync`.

/**
 * Bookings: making a request of one or more samples, the lab's decision on each sample,
 * withdrawing and cancelling, plus the two read shapes every booking screen
 * uses: the list row and the booking detail.
 *
 * Every endpoint that acts on one booking (`POST /bookings/:id/...`, including
 * the dispatch, intake, report, dispute and rating endpoints in the other files)
 * answers with the full, updated `bookingDetailSchema`, so the page can re-render
 * without a second request.
 *
 * `:id` in booking paths is the booking's UUID. The human code (`LS-24811`) is
 * the `code` field.
 */
import { z } from 'zod';
import { BOOKING_ACTIONS, BOOKING_EVENT_TYPES, PROGRESS_STEPS, TRANSITION_ACTORS } from './booking-transitions';
import {
  bookingCodeSchema,
  bookingFlagSchema,
  bookingStatusSchema,
  cancelledBySchema,
  counterStatusSchema,
  csvEnumSchema,
  dateSchema,
  dispatchModeSchema,
  fileRefSchema,
  hazardClassSchema,
  idSchema,
  longTextSchema,
  pageQuerySchema,
  paginated,
  paiseSchema,
  queryBooleanSchema,
  refundStatusSchema,
  rejectReasonSchema,
  sampleStatusSchema,
  intakeOutcomeSchema,
  sampleRefSchema,
  shortTextSchema,
  signedPaiseSchema,
  timestampSchema,
} from './common';
import { requestFormAnswersSchema, requestFormResponseSchema } from './request-form';
import { dispatchSchema } from './dispatch';
import { disputeSchema, ratingSchema } from './dispute';
import { BOOKING_STATUSES, type BookingStatus, type BookingViewer } from './enums';
import { fileIdsSchema } from './files';
import { intakeChecklistSchema, intakeSchema } from './intake';
import { paymentSummarySchema, priceBreakdownSchema, refundSummarySchema } from './payment';
import { reportSchema } from './report';

export const bookingActionSchema = z.enum(BOOKING_ACTIONS);
export const bookingEventTypeSchema = z.enum(BOOKING_EVENT_TYPES);
export const transitionActorSchema = z.enum(TRANSITION_ACTORS);

/** Most samples one booking may have (LabConnect feedback A2: a high sanity ceiling, not "unlimited"). */
export const MAX_SAMPLES_PER_BOOKING = 50;
/** Most filled request-form PDFs one test of a sample may carry (feedback A2). */
export const MAX_REQUEST_FORM_PDFS = 20;
/** Most tests one sample may have. */
export const MAX_LINES_PER_BOOKING = 30;

/**
 * The request form the buyer sent for one test of a sample (LabConnect feedback B1.1): the filled
 * copies of the lab's PDF template, or the answers to its online form.
 */
export const bookingSampleTestFormSchema = z.object({
  /** The test this form is for (`BookingLine.scopeLineId`). */
  scopeLineId: idSchema,
  /** The lab's name for the test, copied at booking time. */
  parameter: z.string(),
  /** The buyer's filled copies of the lab's PDF template. */
  files: z.array(fileRefSchema),
  /** The answers to the online form, with the questions as they were when booked. */
  responses: z.array(requestFormResponseSchema).nullable(),
});
export type BookingSampleTestForm = z.infer<typeof bookingSampleTestFormSchema>;

/* ---------- create ---------- */

/**
 * One sample of a request: what the buyer calls it, its grade and quantity, the tests to run on
 * it and its request form.
 *
 * - `scopeLineIds`: tests of the lab, all on one product (the sample's material). A test of another
 *   lab or an inactive one is `TEST_NOT_AVAILABLE`. "Price on request" tests are allowed; the lab
 *   prices them when it accepts the sample.
 * - `grade` and `quantity`: required when the lab says so (`LabDetail.sampleFieldRules`).
 * - `testForms`: one entry per selected test that has a request form (`PublicTest.requestForm`):
 *   `fileIds`, the PDF template filled in (kind `test_request_form`, up to `MAX_REQUEST_FORM_PDFS`),
 *   or `answers` to the online form. When a test offers a form, one of the two is required for it.
 */
export const bookingSampleInputSchema = z.object({
  name: shortTextSchema,
  grade: shortTextSchema.optional(),
  quantity: shortTextSchema.optional(),
  scopeLineIds: z
    .array(idSchema)
    .min(1)
    .max(MAX_LINES_PER_BOOKING)
    .refine((ids) => new Set(ids).size === ids.length, { message: 'Each test once' }),
  testForms: z
    .array(
      z.object({
        scopeLineId: idSchema,
        fileIds: z.array(idSchema).max(MAX_REQUEST_FORM_PDFS).default([]),
        answers: requestFormAnswersSchema.optional(),
      }),
    )
    .max(MAX_LINES_PER_BOOKING)
    .default([])
    .refine((forms) => new Set(forms.map((form) => form.scopeLineId)).size === forms.length, { message: 'One request form per test' }),
});
export type BookingSampleInput = z.infer<typeof bookingSampleInputSchema>;

/**
 * `POST /bookings`: the buyer submits a request to one lab: one or more samples
 * (`MAX_SAMPLES_PER_BOOKING`), each with its own tests, plus what is common to all of them.
 *
 * - `buyerSiteId`: the site the samples come from; the default site when left out.
 * - `requestedDate`: when the samples are expected at the lab: tomorrow or later, not one of the
 *   lab's holidays.
 * - `documentFileIds`: optional extra documents (kind `booking_doc`).
 *
 * A lab that is not bookable is `LAB_NOT_BOOKABLE`. Prices and fee rates are copied onto the
 * booking here and do not follow later changes.
 */
export const createBookingBodySchema = z.object({
  labSiteId: idSchema,
  buyerSiteId: idSchema.optional(),
  samples: z.array(bookingSampleInputSchema).min(1).max(MAX_SAMPLES_PER_BOOKING),
  hazardClass: hazardClassSchema.default('none'),
  dispatchMode: dispatchModeSchema,
  requestedDate: dateSchema,
  notes: longTextSchema.optional(),
  documentFileIds: fileIdsSchema.default([]),
});
export type CreateBookingBody = z.infer<typeof createBookingBodySchema>;

/* ---------- actions ---------- */

/** `POST /bookings/:id/reject`: the lab rejects a `REQUESTED` booking. `other` needs a note. */
export const rejectBookingBodySchema = z
  .object({
    reason: rejectReasonSchema,
    note: longTextSchema.optional(),
  })
  .refine((v) => v.reason !== 'other' || !!v.note, { message: 'Say why', path: ['note'] });
export type RejectBookingBody = z.infer<typeof rejectBookingBodySchema>;

/**
 * `POST /bookings/:id/accept`: the lab's answer to a `REQUESTED` booking, one decision per sample.
 * Every sample must be decided, and at least one accepted (to turn the whole request down use
 * `POST /bookings/:id/reject`). A rejected sample needs a `reason` (`other` also a `note`) and is
 * dropped from the price. An accepted sample's "price on request" tests need their price in
 * `prices` (by booking line id). The booking's amounts become the sums over the accepted samples.
 */
export const acceptBookingBodySchema = z
  .object({
    samples: z
      .array(
        z
          .object({
            sampleId: idSchema,
            decision: z.enum(['accept', 'reject']),
            reason: rejectReasonSchema.optional(),
            note: longTextSchema.optional(),
            prices: z.array(z.object({ lineId: idSchema, unitPricePaise: paiseSchema })).max(MAX_LINES_PER_BOOKING).default([]),
          })
          .superRefine((v, ctx) => {
            if (v.decision !== 'reject') return;
            if (!v.reason) ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Say why the sample is rejected' });
            else if (v.reason === 'other' && !v.note) ctx.addIssue({ code: 'custom', path: ['note'], message: 'Say why' });
          }),
      )
      .min(1)
      .max(MAX_SAMPLES_PER_BOOKING),
  })
  .superRefine((v, ctx) => {
    const ids = v.samples.map((sample) => sample.sampleId);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', path: ['samples'], message: 'Decide each sample once' });
    if (!v.samples.some((sample) => sample.decision === 'accept')) {
      ctx.addIssue({ code: 'custom', path: ['samples'], message: 'Accept at least one sample, or reject the request' });
    }
  });
export type AcceptBookingBody = z.infer<typeof acceptBookingBodySchema>;

/**
 * `POST /bookings/:id/cancel`: the buyer (from `ACCEPTED` or `PAID`) or the lab
 * (from `PAID`, `SHIPPED` or `AWAITING_DROP`) cancels. After payment this creates
 * a refund by the PLAN A5 table. The admin uses `POST /admin/bookings/:id/cancel`.
 */
export const cancelBookingBodySchema = z.object({
  reason: longTextSchema,
});
export type CancelBookingBody = z.infer<typeof cancelBookingBodySchema>;

/* ---------- shared pieces of the read shapes ---------- */

export const progressSchema = z.object({
  /** Index into `PROGRESS_STEPS` (0 to 6): the step the booking is at, or where it stopped. */
  step: z.int().min(0).max(PROGRESS_STEPS.length - 1),
  /** The booking left the flow at `step` (one of the five exit statuses). */
  exited: z.boolean(),
});
export type Progress = z.infer<typeof progressSchema>;

/** Every stored deadline of a booking. A deadline that does not apply (yet) is `null`. */
export const bookingDeadlinesSchema = z.object({
  /** The lab must answer the request by this time. */
  labRespondBy: timestampSchema.nullable(),
  /** The buyer must answer the counter by this time. */
  counterRespondBy: timestampSchema.nullable(),
  /** The buyer must pay by this time. */
  payBy: timestampSchema.nullable(),
  /** A dispute can be raised until this time. */
  disputeUntil: timestampSchema.nullable(),
  /** Check-in date plus the longest turnaround among the tests. Informational: nothing expires. */
  reportDueDate: dateSchema.nullable(),
});
export type BookingDeadlines = z.infer<typeof bookingDeadlinesSchema>;


/** A released report as listed on booking rows and the Reports page. */
export const reportBriefSchema = z.object({
  id: idSchema,
  ulr: z.string(),
  /** The lab's own report number, shown beside the ULR; `null` on reports uploaded before 6.2. */
  reportNumber: z.string().nullable(),
  version: z.int().min(1),
  /** `null` for an older report that covers all samples. */
  sampleRef: sampleRefSchema.nullable(),
  releasedAt: timestampSchema,
});
export type ReportBrief = z.infer<typeof reportBriefSchema>;

/* ---------- list ---------- */

/**
 * Named filters matching the prototype's filter chips. What "needs action"
 * means depends on the caller's role: see `NEEDS_ACTION_STATUSES`.
 * - `all`: everything the caller may see
 * - `needs_action`: the caller has something to do
 * - `in_progress`: before `RELEASED`, not an exit, and not waiting on the caller
 * - `active`: not an exit and not `CLOSED`
 * - `completed`: `RELEASED`, `DISPUTED` or `CLOSED`
 * - `ended`: the five exits
 */
export const BOOKING_LIST_VIEWS = ['all', 'needs_action', 'in_progress', 'active', 'completed', 'ended'] as const;
export type BookingListView = (typeof BOOKING_LIST_VIEWS)[number];

/**
 * Statuses in which a booking waits on each role. For the admin a booking also
 * needs action when it has any flag or a pending refund, whatever its status.
 */
export const NEEDS_ACTION_STATUSES: Record<BookingViewer, readonly BookingStatus[]> = {
  buyer: ['COUNTERED', 'ACCEPTED', 'PAID', 'DEVIATION_PENDING'],
  lab: ['REQUESTED', 'SHIPPED', 'AWAITING_DROP', 'IN_TESTING'],
  admin: ['DISPUTED'],
};

/**
 * - `recent`: last changed first (default)
 * - `reply_deadline`: `labRespondBy` soonest first (the lab's request inbox)
 * - `arrival`: expected arrival soonest first (the lab's intake list)
 * - `report_due`: `reportDueDate` soonest first (the lab's testing list)
 */
export const BOOKING_LIST_SORTS = ['recent', 'reply_deadline', 'arrival', 'report_due'] as const;
export type BookingListSort = (typeof BOOKING_LIST_SORTS)[number];

/**
 * `GET /bookings` query. A buyer gets its organisation's bookings, a lab its
 * site's, the admin all of them (the admin's own list with more filters is
 * `GET /admin/bookings`). `view` and `status` combine with AND.
 */
export const listBookingsQuerySchema = pageQuerySchema.extend({
  view: z.enum(BOOKING_LIST_VIEWS).default('all'),
  /** One or more statuses, comma-separated: `status=PAID,SHIPPED,AWAITING_DROP`. */
  status: csvEnumSchema(BOOKING_STATUSES).optional(),
  /** Matches booking code, item, batch, lab name and buyer name. */
  q: z.string().trim().max(200).optional(),
  /** Only bookings with (or without) a released report: the Reports page uses `true`. */
  hasReport: queryBooleanSchema.optional(),
  sort: z.enum(BOOKING_LIST_SORTS).default('recent'),
});
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;

/**
 * One row of a booking list. Carries what the prototype's rows, the lab's
 * request cards, intake cards and testing cards show.
 *
 * Role visibility: `labNetPaise` is sent to the lab and the admin only.
 */
export const bookingListItemSchema = z.object({
  id: idSchema,
  code: bookingCodeSchema,
  status: bookingStatusSchema,
  /** The samples, in order. */
  samples: z.array(z.object({ id: idSchema, seq: z.int().min(1), sampleRef: sampleRefSchema, name: z.string(), status: sampleStatusSchema })).min(1),
  hazardClass: hazardClassSchema,
  dispatchMode: dispatchModeSchema,
  /** When the samples are expected at the lab. */
  requestedDate: dateSchema,
  /** One entry per booked test, in order of the samples. */
  lines: z.array(
    z.object({
      sampleId: idSchema,
      parameter: z.string(),
      method: z.string(),
      unitPricePaise: paiseSchema.nullable(),
      isAccredited: z.boolean(),
    }),
  ),
  lab: z.object({ id: idSchema, name: z.string() }),
  buyer: z.object({ orgId: idSchema, orgName: z.string() }),
  flags: z.array(bookingFlagSchema),
  /** The caller has something to do on this booking. */
  needsAction: z.boolean(),
  progress: progressSchema,
  deadlines: bookingDeadlinesSchema,
  /** The tests amount: the sum of the accepted samples' line prices. */
  testsPaise: paiseSchema,
  /** What the buyer pays. */
  totalPaise: paiseSchema,
  /** Lab and admin only. */
  labNetPaise: paiseSchema.optional(),
  /** `null` until dispatch is recorded. */
  dispatch: z
    .object({
      mode: dispatchModeSchema,
      courierName: z.string().nullable(),
      awbNo: z.string().nullable(),
      expectedArrival: dateSchema,
    })
    .nullable(),
  /** The lab's sample ids, set at intake; empty before. */
  labSampleIds: z.array(z.string()),
  /** Current released reports; empty before release. */
  reports: z.array(reportBriefSchema),
  /** `null` when no refund was created. */
  refund: z.object({ amountPaise: paiseSchema, status: refundStatusSchema }).nullable(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type BookingListItem = z.infer<typeof bookingListItemSchema>;

/**
 * `GET /bookings` response: the list envelope plus, for the filter chips, how
 * many of the caller's bookings fall in each view (ignoring the other filters).
 */
export const bookingListSchema = paginated(bookingListItemSchema).extend({
  viewCounts: z.record(z.enum(BOOKING_LIST_VIEWS), z.int().min(0)),
});
export type BookingList = z.infer<typeof bookingListSchema>;

/* ---------- detail ---------- */

export const bookingLineSchema = z.object({
  id: idSchema,
  sampleId: idSchema,
  /** The lab's test this line was copied from; `null` if the lab has since deleted it. */
  scopeLineId: idSchema.nullable(),
  parameter: z.string(),
  product: z.string(),
  method: z.string(),
  /** Price copied at request time. `null` is "price on request" until the lab accepts the sample with a price. */
  unitPricePaise: paiseSchema.nullable(),
  tatDays: z.int().min(1),
  /** Whether the lab declared the test accredited when it was booked. */
  isAccredited: z.boolean(),
});
export type BookingLine = z.infer<typeof bookingLineSchema>;

/**
 * One sample of a booking. Its tests are the booking's `lines` with its `sampleId`.
 * Role visibility: `labNetPaise` goes to the lab and the admin only.
 */
export const sampleSchema = z.object({
  id: idSchema,
  /** 1-based. */
  seq: z.int().min(1),
  sampleRef: sampleRefSchema,
  name: z.string(),
  grade: z.string().nullable(),
  quantity: z.string().nullable(),
  status: sampleStatusSchema,
  /** Set when the lab rejected the sample at review. */
  rejectReason: rejectReasonSchema.nullable(),
  rejectNote: z.string().nullable(),
  /** The sample's tests amount and what the buyer pays for it (tests, GST, fee and its GST). */
  testsPaise: paiseSchema,
  totalPaise: paiseSchema,
  /** Lab and admin only. */
  labNetPaise: paiseSchema.optional(),
  /** The request forms the buyer sent, one per test that has one (feedback B1.1); empty when none. */
  requestForms: z.array(bookingSampleTestFormSchema),
  /** The lab's own id for the sample; `null` until intake. */
  labSampleId: z.string().nullable(),
  /** What the lab found at intake; `null` before. */
  intake: z
    .object({ outcome: intakeOutcomeSchema, checklist: intakeChecklistSchema.nullable(), note: z.string().nullable() })
    .nullable(),
});
export type Sample = z.infer<typeof sampleSchema>;

/** The lab's counter, on bookings made before counters were removed. */
export const counterSchema = z.object({
  /** `null` when the lab did not change the date. */
  proposedDate: dateSchema.nullable(),
  priceAdjustmentPaise: signedPaiseSchema,
  /** `null` when the lab did not change the quantity. */
  proposedQtyPerSample: z.string().nullable(),
  note: z.string(),
  status: counterStatusSchema,
  respondBy: timestampSchema,
  createdAt: timestampSchema,
});
export type Counter = z.infer<typeof counterSchema>;

/** One entry of the booking's timeline (`booking_events`), oldest first in the detail. */
export const bookingEventSchema = z.object({
  id: idSchema,
  type: bookingEventTypeSchema,
  /** A sentence ready to show, e.g. "Sent by Blue Dart, AWB 81234567890". Written by the server. */
  text: z.string(),
  actorRole: transitionActorSchema,
  /** The person's name, or "Lab Connect" for the system. */
  actorName: z.string(),
  /** `null` for events that did not change the status. */
  fromStatus: bookingStatusSchema.nullable(),
  toStatus: bookingStatusSchema.nullable(),
  /** Set when the event is about one sample. */
  sampleId: idSchema.nullable(),
  createdAt: timestampSchema,
});
export type BookingEvent = z.infer<typeof bookingEventSchema>;

/** Where the lab's share of a paid booking stands. */
export const LAB_SHARE_STATUSES = ['pending', 'available', 'refunded'] as const;
export type LabShareStatus = (typeof LAB_SHARE_STATUSES)[number];

/**
 * `GET /bookings/:id` response, and the response of every booking action.
 * The same shape for all three roles; fields a role may not see are left out
 * (optional keys) or emptied, as noted on each field:
 *
 * - buyer never gets: `price.commission*`, `price.labNetPaise`,
 *   `price.platformRevenuePaise`, `labShareStatus`, draft reports
 * - lab never gets: `price.platformRevenuePaise`, `payment.gatewayRef`,
 *   `reports[].shareLinks`
 * - `buyer.email` and `buyer.phone` go to the lab and the admin only
 * - `allowedActions` is computed for the caller
 */
export const bookingDetailSchema = z.object({
  id: idSchema,
  code: bookingCodeSchema,
  status: bookingStatusSchema,

  hazardClass: hazardClassSchema,
  /** Chosen at booking time; `dispatch.mode` is how it was actually sent. */
  dispatchMode: dispatchModeSchema,
  /** When the samples are expected at the lab. */
  requestedDate: dateSchema,
  notes: z.string().nullable(),

  /** Set when the status is `REJECTED`. */
  rejectReason: rejectReasonSchema.nullable(),
  rejectNote: z.string().nullable(),
  /** Set when the status is `CANCELLED`. */
  cancelledBy: cancelledBySchema.nullable(),
  cancelReason: z.string().nullable(),

  flags: z.array(bookingFlagSchema),
  deadlines: bookingDeadlinesSchema,
  progress: progressSchema,

  lab: z.object({
    id: idSchema,
    name: z.string(),
    address: z.string(),
    city: z.string(),
    nablCertNo: z.string(),
    receivingHours: z.string(),
  }),
  buyer: z.object({
    orgId: idSchema,
    orgName: z.string(),
    contactName: z.string(),
    /** Lab and admin only. */
    email: z.string().optional(),
    /** Lab and admin only. */
    phone: z.string().nullable().optional(),
    site: z.object({
      id: idSchema,
      label: z.string(),
      address: z.string(),
      city: z.string(),
      pincode: z.string(),
    }),
  }),

  lines: z.array(bookingLineSchema).min(1),
  samples: z.array(sampleSchema).min(1),
  /** `null` unless the lab countered (only on bookings made before counters were removed). */
  counter: counterSchema.nullable(),
  /** Extra documents the buyer attached. */
  documents: z.array(fileRefSchema),

  price: priceBreakdownSchema,
  /** The captured payment; `null` before `PAID`. */
  payment: paymentSummarySchema.nullable(),
  refund: refundSummarySchema.nullable(),
  /** Lab and admin only; `null` before payment. */
  labShareStatus: z.enum(LAB_SHARE_STATUSES).nullable().optional(),

  dispatch: dispatchSchema.nullable(),
  intake: intakeSchema.nullable(),

  /**
   * Every version of every report, newest version first. The buyer gets no
   * drafts, so for the buyer this is empty until the booking is released.
   */
  reports: z.array(reportSchema),
  /** Samples being tested that no current report covers yet. Lab and admin only. */
  uncoveredSampleIds: z.array(idSchema).optional(),

  dispute: disputeSchema.nullable(),
  rating: ratingSchema.nullable(),

  /** The timeline, oldest first. */
  events: z.array(bookingEventSchema),
  /** What the caller may do now. Drive every button from this list. */
  allowedActions: z.array(bookingActionSchema),

  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type BookingDetail = z.infer<typeof bookingDetailSchema>;

/** `POST /bookings` response: the new booking's detail. */
export const bookingCreatedSchema = bookingDetailSchema;
export type BookingCreated = z.infer<typeof bookingCreatedSchema>;
