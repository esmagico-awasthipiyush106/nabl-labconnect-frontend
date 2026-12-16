// GENERATED FILE. Do not edit.
// Source: nabl-labconnect-backend/src/contract. Change it there, then run `pnpm contract:sync`.

/**
 * Search and the public lab page.
 *
 * Distances: for a logged-in buyer the origin is the buyer's default site unless
 * `lat` and `lng` are sent; for everyone else it is `lat`/`lng` from the query.
 * Without an origin `distanceKm` is `null` and `sort=distance` falls back to `best`.
 */
import { z } from 'zod';
import {
  accreditationStatusSchema,
  dateSchema,
  idSchema,
  latSchema,
  lngSchema,
  pageQuerySchema,
  paginated,
  paiseSchema,
} from './common';
import { labTestSchema, sampleFieldRulesSchema, testRequestFormSchema } from './lab-profile';

/**
 * `name` (the default) lists labs alphabetically, available (bookable) labs first;
 * `best` ranks by match relevance. Rating-based sorting was removed for now
 * (NABL enhancements §1.1).
 */
export const LAB_SEARCH_SORTS = ['name', 'best', 'price', 'tat', 'distance'] as const;
export type LabSearchSort = (typeof LAB_SEARCH_SORTS)[number];

const originQuery = {
  lat: z.coerce.number().pipe(latSchema).optional(),
  lng: z.coerce.number().pipe(lngSchema).optional(),
};

/**
 * `GET /search/labs` query. Bookable ("available") labs always sort before labs
 * that are only listed; the default `name` sort then orders them alphabetically.
 */
export const searchLabsQuerySchema = pageQuerySchema
  .extend({
    /** Free text over discipline, product, parameter, method, lab name and city. Empty matches everything. */
    q: z.string().trim().max(200).optional(),
    city: z.string().trim().min(1).max(200).optional(),
    discipline: z.string().trim().min(1).max(200).optional(),
    /** Keep only tests with a turnaround of at most this many days. */
    maxTatDays: z.coerce.number().int().min(1).max(365).optional(),
    /** Keep only labs within this distance of the origin. Needs an origin. */
    radiusKm: z.coerce.number().min(1).max(5000).optional(),
    sort: z.enum(LAB_SEARCH_SORTS).default('name'),
    ...originQuery,
  })
  .refine((v) => (v.lat === undefined) === (v.lng === undefined), { message: 'Send lat and lng together' });
export type SearchLabsQuery = z.infer<typeof searchLabsQuerySchema>;

/* ---------- suggestions ---------- */

/** Fewest characters for which `GET /search/suggest` looks anything up. */
export const SEARCH_SUGGEST_MIN_LENGTH = 2;
/** Most suggestions `GET /search/suggest` returns. */
export const SEARCH_SUGGEST_LIMIT = 8;

/**
 * What a suggestion is: a test (a scope line's parameter), a product, a
 * standard or method, or a lab.
 */
export const SEARCH_SUGGESTION_KINDS = ['test', 'product', 'standard', 'lab'] as const;
export type SearchSuggestionKind = (typeof SEARCH_SUGGESTION_KINDS)[number];

/** `GET /search/suggest` query: the text typed so far in "What do you need tested?". */
export const searchSuggestQuerySchema = z.object({
  q: z.string().trim().max(200),
});
export type SearchSuggestQuery = z.infer<typeof searchSuggestQuerySchema>;

/**
 * One suggestion. Only values of active tests are suggested, so searching for
 * one always finds a lab. `labCount` is how many labs offer it (1 for a lab).
 * A lab carries its `labId` (to open its page) and its city in `detail`.
 */
export const searchSuggestionSchema = z.object({
  kind: z.enum(SEARCH_SUGGESTION_KINDS),
  label: z.string(),
  detail: z.string().nullable(),
  labCount: z.int().min(1),
  labId: idSchema.nullable(),
});
export type SearchSuggestion = z.infer<typeof searchSuggestionSchema>;

/**
 * `GET /search/suggest` response: at most `SEARCH_SUGGEST_LIMIT`, best first;
 * empty for text shorter than `SEARCH_SUGGEST_MIN_LENGTH`.
 */
export const searchSuggestResponseSchema = z.object({
  suggestions: z.array(searchSuggestionSchema),
});
export type SearchSuggestResponse = z.infer<typeof searchSuggestResponseSchema>;

/**
 * A test as shown to buyers in search: an active scope line of a lab, under its `product`, with only
 * the lab's name for it (`parameter`). The test's request form is carried on the lab page
 * (`labDetailTestSchema`), not in these lighter search previews.
 */
export const publicTestSchema = labTestSchema.omit({ isActive: true, nablProduct: true, requestForm: true });
export type PublicTest = z.infer<typeof publicTestSchema>;

/** The lab header shared by a search result and the lab page. */
export const labSummarySchema = z.object({
  id: idSchema,
  name: z.string(),
  address: z.string(),
  city: z.string(),
  nablCertNo: z.string(),
  validTo: dateSchema,
  /** Approved accreditation extension end date; `null` when the lab is not on an extension (NABL §2). */
  extensionValidTo: dateSchema.nullable(),
  accreditationStatus: accreditationStatusSchema,
  acceptingBookings: z.boolean(),
  /** Has a priced test, a valid certificate, active accreditation and is accepting bookings. */
  bookable: z.boolean(),
  ratingAvg: z.number().nullable(),
  ratingCount: z.int().min(0),
  /** Whole kilometres from the origin; `null` without an origin or lab coordinates. */
  distanceKm: z.number().min(0).nullable(),
});
export type LabSummary = z.infer<typeof labSummarySchema>;

export const labSearchResultSchema = labSummarySchema.extend({
  /** Lowest price among the matching priced tests; `null` when all are on request. */
  minPricePaise: paiseSchema.nullable(),
  /** Shortest turnaround among the matching tests. */
  minTatDays: z.int().min(1).nullable(),
  /** How many of the lab's tests match the query. */
  matchingTestCount: z.int().min(1),
  /** The first three matching tests, best match first. */
  matchingTests: z.array(publicTestSchema).max(3),
});
export type LabSearchResult = z.infer<typeof labSearchResultSchema>;

/**
 * `GET /search/labs` response: the list envelope plus the values for the City
 * and Discipline dropdowns (taken from all listed labs, not from this result).
 */
export const labSearchResponseSchema = paginated(labSearchResultSchema).extend({
  facets: z.object({
    cities: z.array(z.string()),
    disciplines: z.array(z.string()),
  }),
});
export type LabSearchResponse = z.infer<typeof labSearchResponseSchema>;

/* ---------- test-first search (NABL enhancements §1.2) ---------- */

/** Sorts for the test-first search. `best` ranks by match relevance; `price`/`tat` compare offerings. */
export const TEST_SEARCH_SORTS = ['best', 'price', 'tat'] as const;
export type TestSearchSort = (typeof TEST_SEARCH_SORTS)[number];

/**
 * `GET /search/tests` query: the same filters as the lab search, but a result is one row per
 * test-at-a-lab (a lab's offering of a test), not a lab. Tests of bookable labs sort first.
 */
export const searchTestsQuerySchema = pageQuerySchema
  .extend({
    /** Free text over discipline, product, parameter, method, lab name and city. Empty matches everything. */
    q: z.string().trim().max(200).optional(),
    city: z.string().trim().min(1).max(200).optional(),
    discipline: z.string().trim().min(1).max(200).optional(),
    /** Keep only tests with a turnaround of at most this many days. */
    maxTatDays: z.coerce.number().int().min(1).max(365).optional(),
    /** Keep only tests of labs within this distance of the origin. Needs an origin. */
    radiusKm: z.coerce.number().min(1).max(5000).optional(),
    sort: z.enum(TEST_SEARCH_SORTS).default('best'),
    ...originQuery,
  })
  .refine((v) => (v.lat === undefined) === (v.lng === undefined), { message: 'Send lat and lng together' });
export type SearchTestsQuery = z.infer<typeof searchTestsQuerySchema>;

/** One row of the test-first search: a lab's offering of a test, with the lab that offers it. */
export const testSearchResultSchema = z.object({
  test: publicTestSchema,
  lab: labSummarySchema,
});
export type TestSearchResult = z.infer<typeof testSearchResultSchema>;

/** `GET /search/tests` response: the list envelope plus the City and Discipline dropdown values. */
export const testSearchResponseSchema = paginated(testSearchResultSchema).extend({
  facets: z.object({
    cities: z.array(z.string()),
    disciplines: z.array(z.string()),
  }),
});
export type TestSearchResponse = z.infer<typeof testSearchResponseSchema>;

/** `GET /labs/:id` query: an optional origin for `distanceKm`. */
export const labDetailQuerySchema = z
  .object(originQuery)
  .refine((v) => (v.lat === undefined) === (v.lng === undefined), { message: 'Send lat and lng together' });
export type LabDetailQuery = z.infer<typeof labDetailQuerySchema>;

/** A test on the lab page: a public test plus its own request form (feedback B1.1/B1.2). */
export const labDetailTestSchema = publicTestSchema.extend({
  /** The test's request form to download/fill/re-upload and/or answer online; `null` when it has none. */
  requestForm: testRequestFormSchema.nullable(),
});
export type LabDetailTest = z.infer<typeof labDetailTestSchema>;

/** `GET /labs/:id` response: the lab page. Suspended and paused labs are still returned, with `bookable: false`. */
export const labDetailSchema = labSummarySchema.extend({
  pincode: z.string(),
  validFrom: dateSchema,
  receivingHours: z.string(),
  /** Distinct disciplines of the lab's active tests. */
  disciplines: z.array(z.string()),
  /** All active tests, including "price on request" ones (`pricePaise: null`), which are selectable. */
  tests: z.array(labDetailTestSchema),
  /** Which sample fields the booking form must require. */
  sampleFieldRules: sampleFieldRulesSchema,
  /** The lab's holidays from today on (`YYYY-MM-DD`): not offered as arrival dates. */
  holidays: z.array(dateSchema),
});
export type LabDetail = z.infer<typeof labDetailSchema>;

