// GENERATED FILE. Do not edit.
// Source: nabl-labconnect-backend/src/contract. Change it there, then run `pnpm contract:sync`.

/**
 * The lab's own profile: details, request form template, tests and prices,
 * required sample fields, holidays and bank account. Every endpoint is scoped to the caller's lab site.
 */
import { z } from 'zod';
import { nablProductSchema } from './nabl';
import {
  accreditationStatusSchema,
  dateSchema,
  fileRefSchema,
  idSchema,
  ifscSchema,
  latSchema,
  lngSchema,
  pageQuerySchema,
  paginated,
  paiseSchema,
  pincodeSchema,
  queryBooleanSchema,
  shortTextSchema,
  timestampSchema,
} from './common';
import { BOOKABILITY_ISSUES } from './enums';
import { requestFormFieldsSchema, requestFormModeSchema } from './request-form';

export const bookabilityIssueSchema = z.enum(BOOKABILITY_ISSUES);

/* ---------- sample fields ---------- */

/** The sample fields a lab may make required. A sample's name is always required. */
export const SAMPLE_FIELD_KEYS = ['grade', 'quantity'] as const;
export type SampleFieldKey = (typeof SAMPLE_FIELD_KEYS)[number];

/**
 * Which sample fields buyers must fill in when booking this lab. Both are optional until the lab
 * says otherwise. `PUT /lab/sample-fields` takes it and answers with the profile.
 */
export const sampleFieldRulesSchema = z.object({
  grade: z.enum(['required', 'optional']).default('optional'),
  quantity: z.enum(['required', 'optional']).default('optional'),
});
export type SampleFieldRules = z.infer<typeof sampleFieldRulesSchema>;

/**
 * NABL enhancements §4.6: the lab's own code at the front of a generated sample id, e.g. "SIGMA" →
 * `SIGMA/26/24811-1` (otherwise the capitals of the lab's name are used). The lab may still type a
 * different id for any sample at intake. Null clears it.
 */
export const sampleRefPrefixSchema = z
  .string()
  .trim()
  .min(1)
  .max(16)
  .regex(/^[A-Za-z0-9][A-Za-z0-9.-]*$/, 'Use letters, digits, . or -');

/** `GET /lab/profile` response; also returned by `PATCH /lab/profile`. */
export const labProfileSchema = z.object({
  id: idSchema,
  name: z.string(),
  nablCertNo: z.string(),
  validFrom: dateSchema,
  validTo: dateSchema,
  accreditationStatus: accreditationStatusSchema,
  address: z.string(),
  city: z.string(),
  pincode: z.string(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  /** Free text shown to buyers and printed on sample slips, e.g. "Mon to Sat, 9:30 am to 6 pm". */
  receivingHours: z.string(),
  acceptingBookings: z.boolean(),
  sampleFieldRules: sampleFieldRulesSchema,
  /** The lab's own prefix for generated sample ids (§4.6); null uses the capitals of the lab's name. */
  sampleRefPrefix: z.string().nullable(),
  ratingAvg: z.number().nullable(),
  ratingCount: z.int().min(0),
  /** True when `bookabilityIssues` is empty: the lab appears as bookable in search. */
  bookable: z.boolean(),
  bookabilityIssues: z.array(bookabilityIssueSchema),
  updatedAt: timestampSchema,
});
export type LabProfile = z.infer<typeof labProfileSchema>;

/**
 * `PATCH /lab/profile`. The lab edits its address, coordinates, hours and the
 * accept-bookings switch. Name and accreditation fields are changed by the admin only.
 */
export const updateLabProfileBodySchema = z
  .object({
    address: z.string().trim().min(1).max(500),
    city: shortTextSchema,
    pincode: pincodeSchema,
    lat: latSchema.nullable(),
    lng: lngSchema.nullable(),
    receivingHours: shortTextSchema,
    acceptingBookings: z.boolean(),
    sampleRefPrefix: sampleRefPrefixSchema.nullable(),
  })
  .partial()
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: 'Send at least one field' });
export type UpdateLabProfileBody = z.infer<typeof updateLabProfileBodySchema>;

/* ---------- tests (scope lines) ---------- */

/** Most PDF request-form templates one test may carry (LabConnect feedback B1.1: multiple TRFs per test). */
export const MAX_TEST_TEMPLATE_PDFS = 20;

/**
 * A test's request form as buyers get it (LabConnect feedback B1.1/B1.2), configured under Edit
 * Test. `null` on a test with no request form.
 */
export const testRequestFormSchema = z.object({
  /** The PDF to download/fill/re-upload, the online form, or either one. */
  mode: requestFormModeSchema,
  /** The online form's questions; empty for pdf-only. */
  fields: requestFormFieldsSchema,
  /** The PDF templates buyers download; empty for form-only. Fetch each link with `GET /files/:id`. */
  templates: z.array(fileRefSchema),
});
export type TestRequestForm = z.infer<typeof testRequestFormSchema>;

/**
 * A test's request form in `POST`/`PATCH /lab/tests`. `templateFileIds` are uploads of kind
 * `request_form_template` to attach (the PDFs buyers download, fill and re-upload); `fields` is the
 * online form. `form` and `both` need at least one question. Send `requestForm: null` to remove it.
 */
export const testRequestFormInputSchema = z
  .object({
    mode: requestFormModeSchema,
    fields: requestFormFieldsSchema.default([]),
    templateFileIds: z.array(idSchema).max(MAX_TEST_TEMPLATE_PDFS).default([]),
  })
  .refine((v) => v.mode === 'pdf' || v.fields.length > 0, { message: 'Add at least one question', path: ['fields'] })
  .refine((v) => new Set(v.templateFileIds).size === v.templateFileIds.length, { message: 'Each template once', path: ['templateFileIds'] });
export type TestRequestFormInput = z.infer<typeof testRequestFormInputSchema>;

/**
 * One test the lab offers. `parameter` is the lab's own name for the test, the only name buyers
 * see. A classified test belongs to a NABL 120 product, and its `product` and `discipline` are that
 * product's name and discipline; a test added before classification (`nablProduct: null`) keeps
 * the text it was added with until the lab picks a product.
 */
export const labTestSchema = z.object({
  id: idSchema,
  discipline: z.string(),
  product: z.string(),
  /** The lab's name for the test. */
  parameter: z.string(),
  method: z.string(),
  range: z.string().nullable(),
  /** Price per sample before GST. `null` means "price on request". */
  pricePaise: paiseSchema.nullable(),
  tatDays: z.int().min(1),
  /** Minimum quantity per sample, as text, e.g. "3 pieces × 600 mm". */
  minQty: z.string().nullable(),
  sampleConditions: z.string().nullable(),
  isActive: z.boolean(),
  /** As declared by the lab, which is responsible for it. */
  isAccredited: z.boolean(),
  nablProduct: nablProductSchema.nullable(),
  /** The test's request form (feedback B1.1/B1.2); `null` when it has none. */
  requestForm: testRequestFormSchema.nullable(),
});
export type LabTest = z.infer<typeof labTestSchema>;

/** `GET /lab/tests` query. `classified: false` lists the tests still to be filed under a NABL product. */
export const listLabTestsQuerySchema = pageQuerySchema.extend({
  isActive: queryBooleanSchema.optional(),
  classified: queryBooleanSchema.optional(),
});
export type ListLabTestsQuery = z.infer<typeof listLabTestsQuerySchema>;

export const labTestListSchema = paginated(labTestSchema);
export type LabTestList = z.infer<typeof labTestListSchema>;

/** Ticked by the lab whenever it sets `isAccredited`: it answers for the declaration. */
const accreditationDeclaredSchema = z.literal(true, { error: 'Confirm that the accreditation status is correct' });

/** `POST /lab/tests`. `discipline` and `product` come from the NABL product. */
export const createLabTestBodySchema = z.object({
  nablProductId: z.int().positive(),
  /** The lab's name for the test. */
  parameter: shortTextSchema,
  method: shortTextSchema,
  range: shortTextSchema.nullable().default(null),
  pricePaise: paiseSchema.nullable(),
  tatDays: z.int().min(1).max(365),
  minQty: shortTextSchema.nullable().default(null),
  sampleConditions: z.string().trim().min(1).max(500).nullable().default(null),
  isActive: z.boolean().default(true),
  isAccredited: z.boolean(),
  accreditationDeclared: accreditationDeclaredSchema,
  /** The test's request form (feedback B1.1/B1.2); `null` for a test with none. */
  requestForm: testRequestFormInputSchema.nullable().default(null),
});
export type CreateLabTestBody = z.infer<typeof createLabTestBodySchema>;

/**
 * `PATCH /lab/tests/:id`. Existing bookings keep the price they copied. Sending `nablProductId`
 * files the test under that product; sending `isAccredited` needs `accreditationDeclared`.
 */
export const updateLabTestBodySchema = z
  .object({
    nablProductId: z.int().positive(),
    parameter: shortTextSchema,
    method: shortTextSchema,
    range: shortTextSchema.nullable(),
    pricePaise: paiseSchema.nullable(),
    tatDays: z.int().min(1).max(365),
    minQty: shortTextSchema.nullable(),
    sampleConditions: z.string().trim().min(1).max(500).nullable(),
    isActive: z.boolean(),
    isAccredited: z.boolean(),
    accreditationDeclared: accreditationDeclaredSchema,
    /** The test's request form (feedback B1.1/B1.2); `null` removes it. */
    requestForm: testRequestFormInputSchema.nullable(),
  })
  .partial()
  .refine((v) => Object.entries(v).some(([key, x]) => key !== 'accreditationDeclared' && x !== undefined), { message: 'Send at least one field' })
  .refine((v) => v.isAccredited === undefined || v.accreditationDeclared === true, {
    path: ['accreditationDeclared'],
    message: 'Confirm that the accreditation status is correct',
  });
export type UpdateLabTestBody = z.infer<typeof updateLabTestBodySchema>;


/* ---------- holidays ---------- */

/** `GET /lab/holidays` and `PUT /lab/holidays` response: every date the lab is closed, ascending. */
export const labHolidaysSchema = z.object({
  dates: z.array(dateSchema),
});
export type LabHolidays = z.infer<typeof labHolidaysSchema>;

/** `PUT /lab/holidays`: replaces the whole list. */
export const setLabHolidaysBodySchema = z.object({
  dates: z
    .array(dateSchema)
    .max(366)
    .refine((dates) => new Set(dates).size === dates.length, { message: 'Dates must be unique' }),
});
export type SetLabHolidaysBody = z.infer<typeof setLabHolidaysBodySchema>;

/* ---------- bank account ---------- */

export const labBankAccountSchema = z.object({
  id: idSchema,
  holderName: z.string(),
  /** Only the last four digits are ever returned, e.g. `XXXXXXXX4321`. */
  accountNoMasked: z.string(),
  ifsc: z.string(),
  /** Payouts need `true`. Set by the admin (`POST /admin/labs/:id/bank-account/verify`), never by the lab. */
  verified: z.boolean(),
  updatedAt: timestampSchema,
});
export type LabBankAccount = z.infer<typeof labBankAccountSchema>;

/** `GET /lab/bank-account` and `PUT /lab/bank-account` response. `null` until the lab adds one. */
export const labBankAccountResponseSchema = z.object({
  bankAccount: labBankAccountSchema.nullable(),
});
export type LabBankAccountResponse = z.infer<typeof labBankAccountResponseSchema>;

/**
 * `PUT /lab/bank-account`: sets or replaces the lab's one account. Replacing it
 * with different details clears `verified` until the admin verifies it again.
 */
export const setLabBankAccountBodySchema = z.object({
  holderName: shortTextSchema,
  accountNo: z.string().trim().regex(/^[0-9]{9,18}$/, 'Expected 9 to 18 digits'),
  ifsc: ifscSchema,
});
export type SetLabBankAccountBody = z.infer<typeof setLabBankAccountBodySchema>;
