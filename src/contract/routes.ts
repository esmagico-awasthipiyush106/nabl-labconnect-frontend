// GENERATED FILE. Do not edit.
// Source: nabl-labconnect-backend/src/contract. Change it there, then run `pnpm contract:sync`.

/**
 * Every endpoint of the API in one typed map: PLAN A8, one entry per endpoint.
 * The backend registers its controllers against this map and the frontend's API
 * client is generated from it, so the two cannot drift apart.
 *
 * - `path` is relative to `API_PREFIX` and uses `:name` placeholders.
 * - `access` is `'public'` (no session needed) or the roles that may call it.
 *   A role is necessary, not sufficient: buyers and labs are always limited to
 *   their own organisation's or site's records.
 * - `params`, `query`, `body` are the request schemas; a missing key means the
 *   endpoint takes none. Query schemas accept the strings a URL carries.
 * - `response` is the body sent with `status`. Errors use `errorSchema`.
 */
import type { z } from 'zod';
import {
  adminCancelBookingBodySchema,
  adminLabListSchema,
  adminLabSchema,
  adminLedgerSchema,
  adminOverviewSchema,
  adminRefundListSchema,
  adminRefundSchema,
  adminUserListSchema,
  adminUserSchema,
  auditLogSchema,
  clearFlagsBodySchema,
  commsLogSchema,
  createAdminLabBodySchema,
  createAdminUserBodySchema,
  grantLabExtensionBodySchema,
  listAdminBookingsQuerySchema,
  listAdminLabsQuerySchema,
  listAdminLedgerQuerySchema,
  listAdminUsersQuerySchema,
  listAuditLogQuerySchema,
  listRefundsQuerySchema,
  setUserRoleBodySchema,
  setUserStatusBodySchema,
  settingsSchema,
  suspendLabBodySchema,
  verifyLabBankAccountBodySchema,
} from './admin';
import { loginBodySchema, meSchema, requestOtpBodySchema, signupBodySchema, signupOtpBodySchema } from './auth';
import {
  bookingCreatedSchema,
  bookingDetailSchema,
  bookingListSchema,
  acceptBookingBodySchema,
  cancelBookingBodySchema,
  createBookingBodySchema,
  listBookingsQuerySchema,
  rejectBookingBodySchema,
} from './booking';
import {
  buyerSiteListSchema,
  buyerSiteSchema,
  createBuyerSiteBodySchema,
  listBuyerSitesQuerySchema,
  updateBuyerSiteBodySchema,
} from './buyer';
import { emptyBodySchema, idParamsSchema, okSchema } from './common';
import { draftParamsSchema, draftResponseSchema, draftSchema, saveDraftBodySchema } from './drafts';
import { recordDispatchBodySchema, sampleSlipsSchema, updateDispatchBodySchema } from './dispatch';
import {
  adminDisputeListSchema,
  adminDisputeSchema,
  clarifyDisputeBodySchema,
  closeDisputeBodySchema,
  listDisputesQuerySchema,
  raiseDisputeBodySchema,
  rateBookingBodySchema,
  settleDisputeBodySchema,
} from './dispute';
import { ROLES, type Role } from './enums';
import { fileLinkSchema, uploadFileBodySchema, uploadedFileSchema } from './files';
import { consentDeviationBodySchema, findIntakeQuerySchema, recordIntakeBodySchema } from './intake';
import {
  approveLabApplicationBodySchema,
  createLabApplicationBodySchema,
  labApplicationListSchema,
  labApplicationReceiptSchema,
  labApplicationSchema,
  labApplicationTemplateSchema,
  listLabApplicationsQuerySchema,
  rejectLabApplicationBodySchema,
} from './lab-application';
import {
  createPayoutBodySchema,
  labBalanceSchema,
  labLedgerSchema,
  listLabLedgerQuerySchema,
  listPayoutsQuerySchema,
  payoutListSchema,
  payoutSchema,
} from './lab-money';
import {
  createLabTestBodySchema,
  labBankAccountResponseSchema,
  labHolidaysSchema,
  labProfileSchema,
  labTestListSchema,
  labTestSchema,
  listLabTestsQuerySchema,
  sampleFieldRulesSchema,
  setLabBankAccountBodySchema,
  setLabHolidaysBodySchema,
  setRequestFormSettingsBodySchema,
  updateLabProfileBodySchema,
  updateLabTestBodySchema,
} from './lab-profile';
import {
  listNotificationsQuerySchema,
  markNotificationsReadBodySchema,
  markNotificationsReadResponseSchema,
  notificationListSchema,
} from './notification';
import { feeRatesSchema } from './money';
import {
  createPaymentBodySchema,
  invoiceListSchema,
  listInvoicesQuerySchema,
  mockGatewayCompleteBodySchema,
  mockGatewayCompleteResponseSchema,
  mockGatewayOrderParamsSchema,
  mockGatewayOrderSchema,
  paymentOrderSchema,
  paymentWebhookBodySchema,
  paymentWebhookResponseSchema,
} from './payment';
import {
  amendReportBodySchema,
  createShareLinkBodySchema,
  reportDownloadSchema,
  reportSchema,
  shareLinkSchema,
  sharedReportSchema,
  sharedTokenParamsSchema,
  ulrParamsSchema,
  releaseReportsBodySchema,
  uploadReportBodySchema,
  verifyHashBodySchema,
  verifyHashResultSchema,
  verifyReportSchema,
} from './report';
import {
  labDetailQuerySchema,
  labDetailSchema,
  labSearchResponseSchema,
  searchLabsQuerySchema,
  searchSuggestQuerySchema,
  searchSuggestResponseSchema,
  searchTestsQuerySchema,
  testSearchResponseSchema,
} from './search';
import { nablGroupsResponseSchema, nablProductListSchema, nablProductsQuerySchema } from './nabl';

/** Every path below is served under this prefix. */
export const API_PREFIX = '/v1';

export const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];

export const ROUTE_AREAS = [
  'auth',
  'buyer',
  'lab-application',
  'lab-profile',
  'search',
  'booking',
  'payment',
  'dispatch',
  'intake',
  'report',
  'lab-money',
  'dispute',
  'admin',
  'files',
  'notification',
  'draft',
] as const;
export type RouteArea = (typeof ROUTE_AREAS)[number];

export type RouteAccess = 'public' | readonly Role[];

export interface RouteDef {
  method: HttpMethod;
  /** Relative to `API_PREFIX`, with `:name` placeholders. */
  path: string;
  area: RouteArea;
  summary: string;
  access: RouteAccess;
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
  response: z.ZodType;
  /** Status of a successful answer. */
  status: 200 | 201;
  /** The body is `multipart/form-data`: `body` describes the text parts, the binary is the `file` part. */
  multipart?: true;
}

const ANY_ROLE = ROLES;
const BUYER = ['buyer'] as const;
const LAB = ['lab'] as const;
/** QCI Super Admin only: platform-level control — user & role management, settings, finances, lab accreditation. */
const SUPER = ['qci_super_admin'] as const;
/** Both administrator tiers: the oversight surface MSME Admin shares with Super Admin — bookings, disputes, comms logs. */
const ADMINS = ['qci_super_admin', 'msme_admin'] as const;
const BUYER_LAB = ['buyer', 'lab'] as const;

function defineRoutes<const T extends Record<string, RouteDef>>(routes: T): T {
  return routes;
}

export const ROUTES = defineRoutes({
  /* ---------- auth ---------- */
  authSignupOtp: {
    method: 'POST',
    path: '/auth/signup/otp',
    area: 'auth',
    summary: 'Check buyer sign-up details and email a code to verify the address',
    access: 'public',
    body: signupOtpBodySchema,
    response: okSchema,
    status: 200,
  },
  authSignup: {
    method: 'POST',
    path: '/auth/signup',
    area: 'auth',
    summary: 'With the emailed code: create a buyer organisation, its user and first site, and log in',
    access: 'public',
    body: signupBodySchema,
    response: meSchema,
    status: 201,
  },
  authRequestOtp: {
    method: 'POST',
    path: '/auth/otp',
    area: 'auth',
    summary: 'Email a one-time login code',
    access: 'public',
    body: requestOtpBodySchema,
    response: okSchema,
    status: 200,
  },
  authLogin: {
    method: 'POST',
    path: '/auth/login',
    area: 'auth',
    summary: 'Log in with email and the emailed code; sets the session cookie',
    access: 'public',
    body: loginBodySchema,
    response: meSchema,
    status: 200,
  },
  authLogout: {
    method: 'POST',
    path: '/auth/logout',
    area: 'auth',
    summary: 'End the session',
    access: ANY_ROLE,
    response: okSchema,
    status: 200,
  },
  authMe: {
    method: 'GET',
    path: '/auth/me',
    area: 'auth',
    summary: 'The logged-in user, its organisation and site',
    access: ANY_ROLE,
    response: meSchema,
    status: 200,
  },

  /* ---------- buyer profile ---------- */
  buyerSitesList: {
    method: 'GET',
    path: '/buyer/sites',
    area: 'buyer',
    summary: "The buyer organisation's sites",
    access: BUYER,
    query: listBuyerSitesQuerySchema,
    response: buyerSiteListSchema,
    status: 200,
  },
  buyerSitesCreate: {
    method: 'POST',
    path: '/buyer/sites',
    area: 'buyer',
    summary: 'Add a site',
    access: BUYER,
    body: createBuyerSiteBodySchema,
    response: buyerSiteSchema,
    status: 201,
  },
  buyerSitesUpdate: {
    method: 'PATCH',
    path: '/buyer/sites/:id',
    area: 'buyer',
    summary: 'Edit a site or make it the default',
    access: BUYER,
    params: idParamsSchema,
    body: updateBuyerSiteBodySchema,
    response: buyerSiteSchema,
    status: 200,
  },

  /* ---------- lab application ---------- */
  labApplicationTemplate: {
    method: 'GET',
    path: '/lab-applications/template',
    area: 'lab-application',
    summary: "Link to the platform's lab application PDF",
    access: 'public',
    response: labApplicationTemplateSchema,
    status: 200,
  },
  labApplicationCreate: {
    method: 'POST',
    path: '/lab-applications',
    area: 'lab-application',
    summary: 'Apply to join as a lab',
    access: 'public',
    body: createLabApplicationBodySchema,
    response: labApplicationReceiptSchema,
    status: 201,
  },
  adminLabApplicationsList: {
    method: 'GET',
    path: '/admin/lab-applications',
    area: 'lab-application',
    summary: 'Lab applications to review',
    access: SUPER,
    query: listLabApplicationsQuerySchema,
    response: labApplicationListSchema,
    status: 200,
  },
  adminLabApplicationGet: {
    method: 'GET',
    path: '/admin/lab-applications/:id',
    area: 'lab-application',
    summary: 'One lab application with its uploaded files',
    access: SUPER,
    params: idParamsSchema,
    response: labApplicationSchema,
    status: 200,
  },
  adminLabApplicationApprove: {
    method: 'POST',
    path: '/admin/lab-applications/:id/approve',
    area: 'lab-application',
    summary: 'Approve an application: creates the lab and invites its user',
    access: SUPER,
    params: idParamsSchema,
    body: approveLabApplicationBodySchema,
    response: labApplicationSchema,
    status: 200,
  },
  adminLabApplicationReject: {
    method: 'POST',
    path: '/admin/lab-applications/:id/reject',
    area: 'lab-application',
    summary: 'Reject an application with a note',
    access: SUPER,
    params: idParamsSchema,
    body: rejectLabApplicationBodySchema,
    response: labApplicationSchema,
    status: 200,
  },

  /* ---------- lab profile ---------- */
  labProfileGet: {
    method: 'GET',
    path: '/lab/profile',
    area: 'lab-profile',
    summary: "The lab's profile and why it is or is not bookable",
    access: LAB,
    response: labProfileSchema,
    status: 200,
  },
  labProfileUpdate: {
    method: 'PATCH',
    path: '/lab/profile',
    area: 'lab-profile',
    summary: 'Edit address, hours or the accept-bookings switch',
    access: LAB,
    body: updateLabProfileBodySchema,
    response: labProfileSchema,
    status: 200,
  },
  labRequestFormSettingsSet: {
    method: 'PUT',
    path: '/lab/request-form/settings',
    area: 'lab-profile',
    summary: "Set each material's request form: PDF, online form or both, its questions and its PDF",
    access: LAB,
    body: setRequestFormSettingsBodySchema,
    response: labProfileSchema,
    status: 200,
  },
  labSampleFieldsSet: {
    method: 'PUT',
    path: '/lab/sample-fields',
    area: 'lab-profile',
    summary: 'Choose which sample fields buyers must fill in',
    access: LAB,
    body: sampleFieldRulesSchema,
    response: labProfileSchema,
    status: 200,
  },
  labTestsList: {
    method: 'GET',
    path: '/lab/tests',
    area: 'lab-profile',
    summary: "The lab's tests and prices",
    access: LAB,
    query: listLabTestsQuerySchema,
    response: labTestListSchema,
    status: 200,
  },
  labTestsCreate: {
    method: 'POST',
    path: '/lab/tests',
    area: 'lab-profile',
    summary: 'Add a test',
    access: LAB,
    body: createLabTestBodySchema,
    response: labTestSchema,
    status: 201,
  },
  labTestsUpdate: {
    method: 'PATCH',
    path: '/lab/tests/:id',
    area: 'lab-profile',
    summary: 'Edit a test or its price',
    access: LAB,
    params: idParamsSchema,
    body: updateLabTestBodySchema,
    response: labTestSchema,
    status: 200,
  },
  labTestsDelete: {
    method: 'DELETE',
    path: '/lab/tests/:id',
    area: 'lab-profile',
    summary: 'Remove a test; bookings that copied it are unaffected',
    access: LAB,
    params: idParamsSchema,
    response: okSchema,
    status: 200,
  },
  labHolidaysGet: {
    method: 'GET',
    path: '/lab/holidays',
    area: 'lab-profile',
    summary: 'Dates the lab is closed',
    access: LAB,
    response: labHolidaysSchema,
    status: 200,
  },
  labHolidaysSet: {
    method: 'PUT',
    path: '/lab/holidays',
    area: 'lab-profile',
    summary: 'Replace the list of closed dates',
    access: LAB,
    body: setLabHolidaysBodySchema,
    response: labHolidaysSchema,
    status: 200,
  },
  labBankAccountGet: {
    method: 'GET',
    path: '/lab/bank-account',
    area: 'lab-profile',
    summary: "The lab's payout bank account, masked",
    access: LAB,
    response: labBankAccountResponseSchema,
    status: 200,
  },
  labBankAccountSet: {
    method: 'PUT',
    path: '/lab/bank-account',
    area: 'lab-profile',
    summary: 'Set or replace the payout bank account',
    access: LAB,
    body: setLabBankAccountBodySchema,
    response: labBankAccountResponseSchema,
    status: 200,
  },

  /* ---------- search ---------- */
  searchLabs: {
    method: 'GET',
    path: '/search/labs',
    area: 'search',
    summary: 'Search labs by product, test or standard',
    access: 'public',
    query: searchLabsQuerySchema,
    response: labSearchResponseSchema,
    status: 200,
  },
  searchTests: {
    method: 'GET',
    path: '/search/tests',
    area: 'search',
    summary: 'Search tests across labs: one row per test-at-a-lab',
    access: 'public',
    query: searchTestsQuerySchema,
    response: testSearchResponseSchema,
    status: 200,
  },
  searchSuggest: {
    method: 'GET',
    path: '/search/suggest',
    area: 'search',
    summary: 'Suggestions for the search box: tests, products, standards and labs',
    access: 'public',
    query: searchSuggestQuerySchema,
    response: searchSuggestResponseSchema,
    status: 200,
  },
  nablGroups: {
    method: 'GET',
    path: '/nabl/groups',
    area: 'search',
    summary: 'NABL 120 disciplines and product groups (testing field)',
    access: 'public',
    response: nablGroupsResponseSchema,
    status: 200,
  },
  nablProducts: {
    method: 'GET',
    path: '/nabl/products',
    area: 'search',
    summary: 'NABL 120 products of a group, or found by name',
    access: 'public',
    query: nablProductsQuerySchema,
    response: nablProductListSchema,
    status: 200,
  },
  labDetail: {
    method: 'GET',
    path: '/labs/:id',
    area: 'search',
    summary: 'The public lab page with its tests',
    access: 'public',
    params: idParamsSchema,
    query: labDetailQuerySchema,
    response: labDetailSchema,
    status: 200,
  },

  /* ---------- booking ---------- */
  bookingCreate: {
    method: 'POST',
    path: '/bookings',
    area: 'booking',
    summary: 'Submit a booking request',
    access: BUYER,
    body: createBookingBodySchema,
    response: bookingCreatedSchema,
    status: 201,
  },
  bookingsList: {
    method: 'GET',
    path: '/bookings',
    area: 'booking',
    summary: "The caller's bookings",
    access: ANY_ROLE,
    query: listBookingsQuerySchema,
    response: bookingListSchema,
    status: 200,
  },
  bookingDetail: {
    method: 'GET',
    path: '/bookings/:id',
    area: 'booking',
    summary: 'One booking with everything its page shows',
    access: ANY_ROLE,
    params: idParamsSchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingWithdraw: {
    method: 'POST',
    path: '/bookings/:id/withdraw',
    area: 'booking',
    summary: 'Buyer withdraws a request the lab has not answered',
    access: BUYER,
    params: idParamsSchema,
    body: emptyBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingCancel: {
    method: 'POST',
    path: '/bookings/:id/cancel',
    area: 'booking',
    summary: 'Buyer or lab cancels; after payment a refund is created by rule',
    access: BUYER_LAB,
    params: idParamsSchema,
    body: cancelBookingBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },

  /* ---------- lab decision ---------- */
  bookingAccept: {
    method: 'POST',
    path: '/bookings/:id/accept',
    area: 'booking',
    summary: 'Lab accepts or rejects each sample, pricing "on request" tests of accepted samples',
    access: LAB,
    params: idParamsSchema,
    body: acceptBookingBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingReject: {
    method: 'POST',
    path: '/bookings/:id/reject',
    area: 'booking',
    summary: 'Lab rejects a request with a reason',
    access: LAB,
    params: idParamsSchema,
    body: rejectBookingBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingCounterAccept: {
    method: 'POST',
    path: '/bookings/:id/counter/accept',
    area: 'booking',
    summary: "Buyer accepts the lab's counter; amounts are recomputed",
    access: BUYER,
    params: idParamsSchema,
    body: emptyBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingCounterDecline: {
    method: 'POST',
    path: '/bookings/:id/counter/decline',
    area: 'booking',
    summary: "Buyer declines the lab's counter",
    access: BUYER,
    params: idParamsSchema,
    body: emptyBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },

  /* ---------- payment ---------- */
  bookingPaymentCreate: {
    method: 'POST',
    path: '/bookings/:id/payments',
    area: 'payment',
    summary: 'Start a payment and get the checkout link',
    access: BUYER,
    params: idParamsSchema,
    body: createPaymentBodySchema,
    response: paymentOrderSchema,
    status: 201,
  },
  paymentWebhook: {
    method: 'POST',
    path: '/webhooks/payment',
    area: 'payment',
    summary: 'Payment gateway callback (signed)',
    access: 'public',
    body: paymentWebhookBodySchema,
    response: paymentWebhookResponseSchema,
    status: 200,
  },
  bookingInvoicesList: {
    method: 'GET',
    path: '/bookings/:id/invoices',
    area: 'payment',
    summary: "A booking's proforma and tax invoices",
    access: ANY_ROLE,
    params: idParamsSchema,
    query: listInvoicesQuerySchema,
    response: invoiceListSchema,
    status: 200,
  },
  mockGatewayOrderGet: {
    method: 'GET',
    path: '/mock-gateway/orders/:orderId',
    area: 'payment',
    summary: 'Mock gateway only: the order the fake checkout page shows',
    access: 'public',
    params: mockGatewayOrderParamsSchema,
    response: mockGatewayOrderSchema,
    status: 200,
  },
  mockGatewayComplete: {
    method: 'POST',
    path: '/mock-gateway/orders/:orderId/complete',
    area: 'payment',
    summary: 'Mock gateway only: pay or fail the order; delivers a signed webhook',
    access: 'public',
    params: mockGatewayOrderParamsSchema,
    body: mockGatewayCompleteBodySchema,
    response: mockGatewayCompleteResponseSchema,
    status: 200,
  },
  publicRatesGet: {
    method: 'GET',
    path: '/settings/rates',
    area: 'payment',
    summary: 'The five current fee rates, for the booking form estimate',
    access: 'public',
    response: feeRatesSchema,
    status: 200,
  },

  /* ---------- dispatch ---------- */
  bookingSlips: {
    method: 'GET',
    path: '/bookings/:id/slips',
    area: 'dispatch',
    summary: 'Data for the printable sample slips',
    access: ANY_ROLE,
    params: idParamsSchema,
    response: sampleSlipsSchema,
    status: 200,
  },
  bookingDispatchRecord: {
    method: 'POST',
    path: '/bookings/:id/dispatch',
    area: 'dispatch',
    summary: 'Buyer records how the sample was sent; count and batch must match',
    access: BUYER,
    params: idParamsSchema,
    body: recordDispatchBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingDispatchUpdate: {
    method: 'PATCH',
    path: '/bookings/:id/dispatch',
    area: 'dispatch',
    summary: 'Buyer corrects courier name, AWB or ETA',
    access: BUYER,
    params: idParamsSchema,
    body: updateDispatchBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },

  /* ---------- intake ---------- */
  labIntakeFind: {
    method: 'GET',
    path: '/lab/intake/find',
    area: 'intake',
    summary: 'Find a booking by the code on a sample slip',
    access: LAB,
    query: findIntakeQuerySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingIntakeRecord: {
    method: 'POST',
    path: '/bookings/:id/intake',
    area: 'intake',
    summary: 'Lab checks the sample in: accepted, deviation or rejected',
    access: LAB,
    params: idParamsSchema,
    body: recordIntakeBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingDeviationConsent: {
    method: 'POST',
    path: '/bookings/:id/deviation/consent',
    area: 'intake',
    summary: 'Buyer agrees to testing the chosen samples despite their deviation; the others are refunded',
    access: BUYER,
    params: idParamsSchema,
    body: consentDeviationBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingDeviationDecline: {
    method: 'POST',
    path: '/bookings/:id/deviation/decline',
    area: 'intake',
    summary: 'Buyer declines every sample in deviation; they are refunded',
    access: BUYER,
    params: idParamsSchema,
    body: emptyBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },

  /* ---------- reports ---------- */
  bookingReportUpload: {
    method: 'POST',
    path: '/bookings/:id/reports',
    area: 'report',
    summary: 'Lab attaches a report PDF and ULR as a draft',
    access: LAB,
    params: idParamsSchema,
    body: uploadReportBodySchema,
    response: bookingDetailSchema,
    status: 201,
  },
  bookingRelease: {
    method: 'POST',
    path: '/bookings/:id/release',
    area: 'report',
    summary: "Lab releases the chosen samples' reports; the booking is released with the last one",
    access: LAB,
    params: idParamsSchema,
    body: releaseReportsBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  reportAmend: {
    method: 'POST',
    path: '/reports/:id/amend',
    area: 'report',
    summary: 'Lab issues a corrected version under the same ULR',
    access: LAB,
    params: idParamsSchema,
    body: amendReportBodySchema,
    response: reportSchema,
    status: 201,
  },
  reportDownload: {
    method: 'GET',
    path: '/reports/:id/download',
    area: 'report',
    summary: 'Short-lived link to a report PDF',
    access: ANY_ROLE,
    params: idParamsSchema,
    response: reportDownloadSchema,
    status: 200,
  },
  reportShareLinkCreate: {
    method: 'POST',
    path: '/reports/:id/share-links',
    area: 'report',
    summary: 'Buyer creates a share link to a released report',
    access: BUYER,
    params: idParamsSchema,
    body: createShareLinkBodySchema,
    response: shareLinkSchema,
    status: 201,
  },
  shareLinkRevoke: {
    method: 'DELETE',
    path: '/share-links/:id',
    area: 'report',
    summary: 'Buyer revokes a share link',
    access: BUYER,
    params: idParamsSchema,
    response: okSchema,
    status: 200,
  },
  sharedReport: {
    method: 'GET',
    path: '/shared/:token',
    area: 'report',
    summary: 'The report behind a share link',
    access: 'public',
    params: sharedTokenParamsSchema,
    response: sharedReportSchema,
    status: 200,
  },
  verifyReport: {
    method: 'GET',
    path: '/verify/:ulr',
    area: 'report',
    summary: 'Check that a ULR is genuine and current',
    access: 'public',
    params: ulrParamsSchema,
    response: verifyReportSchema,
    status: 200,
  },
  verifyReportHash: {
    method: 'POST',
    path: '/verify/:ulr/hash',
    area: 'report',
    summary: "Check a PDF's SHA-256 against the released versions",
    access: 'public',
    params: ulrParamsSchema,
    body: verifyHashBodySchema,
    response: verifyHashResultSchema,
    status: 200,
  },

  /* ---------- lab money ---------- */
  labBalance: {
    method: 'GET',
    path: '/lab/balance',
    area: 'lab-money',
    summary: "The lab's pending and available balances",
    access: LAB,
    response: labBalanceSchema,
    status: 200,
  },
  labLedger: {
    method: 'GET',
    path: '/lab/ledger',
    area: 'lab-money',
    summary: "The lab's ledger entries",
    access: LAB,
    query: listLabLedgerQuerySchema,
    response: labLedgerSchema,
    status: 200,
  },
  labPayoutCreate: {
    method: 'POST',
    path: '/lab/payouts',
    area: 'lab-money',
    summary: 'Disburse the available balance to the bank account',
    access: LAB,
    body: createPayoutBodySchema,
    response: payoutSchema,
    status: 201,
  },
  labPayoutsList: {
    method: 'GET',
    path: '/lab/payouts',
    area: 'lab-money',
    summary: 'Payout history',
    access: LAB,
    query: listPayoutsQuerySchema,
    response: payoutListSchema,
    status: 200,
  },

  /* ---------- disputes and ratings ---------- */
  bookingDisputeRaise: {
    method: 'POST',
    path: '/bookings/:id/dispute',
    area: 'dispute',
    summary: 'Buyer raises a dispute within the dispute window',
    access: BUYER,
    params: idParamsSchema,
    body: raiseDisputeBodySchema,
    response: bookingDetailSchema,
    status: 201,
  },
  bookingConfirmSatisfied: {
    method: 'POST',
    path: '/bookings/:id/confirm-satisfied',
    area: 'dispute',
    summary: 'Buyer accepts the report and closes the booking early',
    access: BUYER,
    params: idParamsSchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingDisputeClarify: {
    method: 'POST',
    path: '/bookings/:id/dispute/clarify',
    area: 'dispute',
    summary: 'Lab posts a clarification on an open dispute; notifies the buyer',
    access: LAB,
    params: idParamsSchema,
    body: clarifyDisputeBodySchema,
    response: bookingDetailSchema,
    status: 201,
  },
  bookingDisputeSettle: {
    method: 'POST',
    path: '/bookings/:id/dispute/settle',
    area: 'dispute',
    summary: 'Lab settles an open dispute itself; the booking is closed',
    access: LAB,
    params: idParamsSchema,
    body: settleDisputeBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  bookingRate: {
    method: 'POST',
    path: '/bookings/:id/rating',
    area: 'dispute',
    summary: 'Buyer rates the lab',
    access: BUYER,
    params: idParamsSchema,
    body: rateBookingBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  adminDisputesList: {
    method: 'GET',
    path: '/admin/disputes',
    area: 'dispute',
    summary: 'Disputes to review',
    access: ADMINS,
    query: listDisputesQuerySchema,
    response: adminDisputeListSchema,
    status: 200,
  },
  adminDisputeClose: {
    method: 'POST',
    path: '/admin/disputes/:id/close',
    area: 'dispute',
    summary: 'Close a dispute with a note; no money moves',
    access: ADMINS,
    params: idParamsSchema,
    body: closeDisputeBodySchema,
    response: adminDisputeSchema,
    status: 200,
  },

  /* ---------- admin ---------- */
  adminOverview: {
    method: 'GET',
    path: '/admin/overview',
    area: 'admin',
    summary: 'Operations dashboard',
    access: ADMINS,
    response: adminOverviewSchema,
    status: 200,
  },
  adminBookingsList: {
    method: 'GET',
    path: '/admin/bookings',
    area: 'admin',
    summary: 'All bookings with search and filters',
    access: ADMINS,
    query: listAdminBookingsQuerySchema,
    response: bookingListSchema,
    status: 200,
  },
  adminBookingCancel: {
    method: 'POST',
    path: '/admin/bookings/:id/cancel',
    area: 'admin',
    summary: 'Cancel a paid booking with a full refund',
    access: ADMINS,
    params: idParamsSchema,
    body: adminCancelBookingBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  adminBookingClearFlags: {
    method: 'POST',
    path: '/admin/bookings/:id/clear-flags',
    area: 'admin',
    summary: "Mark a booking's flags resolved",
    access: ADMINS,
    params: idParamsSchema,
    body: clearFlagsBodySchema,
    response: bookingDetailSchema,
    status: 200,
  },
  adminLabsList: {
    method: 'GET',
    path: '/admin/labs',
    area: 'admin',
    summary: 'All labs with accreditation and bookability',
    access: SUPER,
    query: listAdminLabsQuerySchema,
    response: adminLabListSchema,
    status: 200,
  },
  adminLabCreate: {
    method: 'POST',
    path: '/admin/labs',
    area: 'admin',
    summary: 'Create a lab directly and invite its user',
    access: SUPER,
    body: createAdminLabBodySchema,
    response: adminLabSchema,
    status: 201,
  },
  adminLabSuspend: {
    method: 'POST',
    path: '/admin/labs/:id/suspend',
    area: 'admin',
    summary: "Suspend a lab's accreditation and flag its open bookings",
    access: SUPER,
    params: idParamsSchema,
    body: suspendLabBodySchema,
    response: adminLabSchema,
    status: 200,
  },
  adminLabRestore: {
    method: 'POST',
    path: '/admin/labs/:id/restore',
    area: 'admin',
    summary: 'Restore a suspended lab',
    access: SUPER,
    params: idParamsSchema,
    body: emptyBodySchema,
    response: adminLabSchema,
    status: 200,
  },
  adminLabBankAccountVerify: {
    method: 'POST',
    path: '/admin/labs/:id/bank-account/verify',
    area: 'admin',
    summary: "Mark a lab's bank account verified, or take the mark away",
    access: SUPER,
    params: idParamsSchema,
    body: verifyLabBankAccountBodySchema,
    response: adminLabSchema,
    status: 200,
  },
  adminLabGrantExtension: {
    method: 'POST',
    path: '/admin/labs/:id/accreditation-extension',
    area: 'admin',
    summary: 'Grant or clear a lab accreditation extension',
    access: SUPER,
    params: idParamsSchema,
    body: grantLabExtensionBodySchema,
    response: adminLabSchema,
    status: 200,
  },
  adminRefundsList: {
    method: 'GET',
    path: '/admin/refunds',
    area: 'admin',
    summary: 'Refunds created by the refund rules',
    access: SUPER,
    query: listRefundsQuerySchema,
    response: adminRefundListSchema,
    status: 200,
  },
  adminRefundProcess: {
    method: 'POST',
    path: '/admin/refunds/:id/process',
    area: 'admin',
    summary: 'Send a pending refund through the gateway',
    access: SUPER,
    params: idParamsSchema,
    body: emptyBodySchema,
    response: adminRefundSchema,
    status: 200,
  },
  adminLedger: {
    method: 'GET',
    path: '/admin/ledger',
    area: 'admin',
    summary: 'Platform ledger with totals',
    access: SUPER,
    query: listAdminLedgerQuerySchema,
    response: adminLedgerSchema,
    status: 200,
  },
  adminSettingsGet: {
    method: 'GET',
    path: '/admin/settings',
    area: 'admin',
    summary: 'Fee rates, timers and the application template',
    access: SUPER,
    response: settingsSchema,
    status: 200,
  },
  adminSettingsSet: {
    method: 'PUT',
    path: '/admin/settings',
    area: 'admin',
    summary: 'Replace the platform settings',
    access: SUPER,
    body: settingsSchema,
    response: settingsSchema,
    status: 200,
  },
  adminAuditLog: {
    method: 'GET',
    path: '/admin/audit-log',
    area: 'admin',
    summary: 'Admin actions outside bookings',
    access: SUPER,
    query: listAuditLogQuerySchema,
    response: auditLogSchema,
    status: 200,
  },

  /* ---------- user management (section 9.3) ---------- */
  adminUsersList: {
    method: 'GET',
    path: '/admin/users',
    area: 'admin',
    summary: 'All users with their role, status and organisation',
    access: SUPER,
    query: listAdminUsersQuerySchema,
    response: adminUserListSchema,
    status: 200,
  },
  adminUserCreate: {
    method: 'POST',
    path: '/admin/users',
    area: 'admin',
    summary: 'Invite a new administrator (Super Admin or MSME Admin)',
    access: SUPER,
    body: createAdminUserBodySchema,
    response: adminUserSchema,
    status: 201,
  },
  adminUserSetStatus: {
    method: 'POST',
    path: '/admin/users/:id/status',
    area: 'admin',
    summary: 'Enable or disable a user account',
    access: SUPER,
    params: idParamsSchema,
    body: setUserStatusBodySchema,
    response: adminUserSchema,
    status: 200,
  },
  adminUserSetRole: {
    method: 'POST',
    path: '/admin/users/:id/role',
    area: 'admin',
    summary: 'Move an administrator between the Super Admin and MSME Admin tiers',
    access: SUPER,
    params: idParamsSchema,
    body: setUserRoleBodySchema,
    response: adminUserSchema,
    status: 200,
  },

  /* ---------- communication log (section 9.4) ---------- */
  adminBookingCommsLog: {
    method: 'GET',
    path: '/admin/bookings/:id/comms-log',
    area: 'admin',
    summary: "A booking's full communication history: events, dispute messages and notifications",
    access: ADMINS,
    params: idParamsSchema,
    response: commsLogSchema,
    status: 200,
  },

  /* ---------- files and notifications ---------- */
  fileUpload: {
    method: 'POST',
    path: '/files',
    area: 'files',
    summary: 'Upload one file (multipart) and get its id',
    access: 'public',
    body: uploadFileBodySchema,
    response: uploadedFileSchema,
    status: 201,
    multipart: true,
  },
  fileGet: {
    method: 'GET',
    path: '/files/:id',
    area: 'files',
    summary: "A file's details and a short-lived download link",
    access: ANY_ROLE,
    params: idParamsSchema,
    response: fileLinkSchema,
    status: 200,
  },
  fileDelete: {
    method: 'DELETE',
    path: '/files/:id',
    area: 'files',
    summary: "Delete one of the caller's uploads that is not attached to anything yet",
    access: ANY_ROLE,
    params: idParamsSchema,
    response: okSchema,
    status: 200,
  },
  notificationsList: {
    method: 'GET',
    path: '/notifications',
    area: 'notification',
    summary: "The user's in-app notifications",
    access: ANY_ROLE,
    query: listNotificationsQuerySchema,
    response: notificationListSchema,
    status: 200,
  },
  notificationsRead: {
    method: 'POST',
    path: '/notifications/read',
    area: 'notification',
    summary: 'Mark notifications read',
    access: ANY_ROLE,
    body: markNotificationsReadBodySchema,
    response: markNotificationsReadResponseSchema,
    status: 200,
  },

  /* ---------- drafts ---------- */

  draftGet: {
    method: 'GET',
    path: '/drafts/:kind/:scopeId',
    area: 'draft',
    summary: "The caller's auto-saved draft of a form, if any",
    access: BUYER_LAB,
    params: draftParamsSchema,
    response: draftResponseSchema,
    status: 200,
  },
  draftSave: {
    method: 'PUT',
    path: '/drafts/:kind/:scopeId',
    area: 'draft',
    summary: "Save the caller's draft of a form (replaces it)",
    access: BUYER_LAB,
    params: draftParamsSchema,
    body: saveDraftBodySchema,
    response: draftSchema,
    status: 200,
  },
  draftDelete: {
    method: 'DELETE',
    path: '/drafts/:kind/:scopeId',
    area: 'draft',
    summary: "Throw away the caller's draft of a form",
    access: BUYER_LAB,
    params: draftParamsSchema,
    response: okSchema,
    status: 200,
  },
});

/* ---------- types and helpers ---------- */

export type RouteKey = keyof typeof ROUTES;
export const ROUTE_KEYS = Object.keys(ROUTES) as RouteKey[];

type SchemaOf<K extends RouteKey, P extends 'params' | 'query' | 'body'> = (typeof ROUTES)[K] extends Record<
  P,
  infer S extends z.ZodType
>
  ? S
  : never;

/** Parsed path parameters of a route (`never` when it has none). */
export type RouteParams<K extends RouteKey> = z.output<SchemaOf<K, 'params'>>;
/** What a client passes as the query: values before defaults and coercion. */
export type RouteQueryInput<K extends RouteKey> = z.input<SchemaOf<K, 'query'>>;
/** The query after parsing, as a controller receives it. */
export type RouteQuery<K extends RouteKey> = z.output<SchemaOf<K, 'query'>>;
/** What a client sends as the body: fields with defaults may be left out. */
export type RouteBodyInput<K extends RouteKey> = z.input<SchemaOf<K, 'body'>>;
/** The body after parsing, as a controller receives it. */
export type RouteBody<K extends RouteKey> = z.output<SchemaOf<K, 'body'>>;
/** The successful response body. */
export type RouteResponse<K extends RouteKey> = z.output<(typeof ROUTES)[K]['response']>;

/** Whether a caller may use the route. `null` is a caller without a session. */
export function canAccess(route: RouteDef, role: Role | null): boolean {
  if (route.access === 'public') return true;
  return role !== null && route.access.includes(role);
}

/** Names of the `:placeholders` in a path, in order. */
export function pathParamNames(path: string): string[] {
  return Array.from(path.matchAll(/:([A-Za-z][A-Za-z0-9]*)/g), (m) => m[1] as string);
}

/**
 * Fills a path's placeholders and URL-encodes the values. Throws when a
 * placeholder has no value. The result is still relative to `API_PREFIX`.
 */
export function buildPath(path: string, params: Record<string, string | number> = {}): string {
  return path.replace(/:([A-Za-z][A-Za-z0-9]*)/g, (_, name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`Missing path parameter "${name}" for ${path}`);
    return encodeURIComponent(String(value));
  });
}
