import type { FieldError, Resolver } from 'react-hook-form';
import {
  DISPATCH_MODES,
  HAZARD_CLASSES,
  MAX_SAMPLES_PER_BOOKING,
  SAMPLE_FIELD_KEYS,
  cancelBookingBodySchema,
  createBookingBodySchema,
  materialKey,
  rejectBookingBodySchema,
  type CreateBookingBody,
  type SampleFieldRules,
  type DispatchMode,
  type FileRef,
  type FormField,
  type HazardClass,
  type LabDetail,
  type LabDetailTest,
  type RejectReason,
  type RequestFormAnswers,
} from '@/contract';
import { answerErrors, blankAnswers } from '@/features/request-form/answers';
import { contractResolver, textOrNull } from '@/lib/forms';

/* ---------- book a test ---------- */

/** How the buyer sends a test's request form, when the lab offers both. */
export type RequestFormMethod = 'form' | 'pdf';

/** One test's request form as the inputs hold it: filled PDFs (uploaded when picked) or online answers. */
export interface TestFormEntry {
  method: RequestFormMethod;
  files: FileRef[];
  /** Answers to the test's online form, by question id. */
  answers: RequestFormAnswers;
}

/** One sample of the booking form. */
export interface SampleFormValues {
  /** Stable within the form, for React keys only. */
  uid: string;
  name: string;
  grade: string;
  quantity: string;
  /** `materialKey` of the product its tests are on; empty until one is chosen. */
  material: string;
  /** The lab's tests chosen for it, all on `material`. */
  testIds: string[];
  /** Each chosen test's request form, by test id (feedback B1.1). */
  testForms: Record<string, TestFormEntry>;
}

/** What the inputs of the booking form hold. Files are uploaded when picked. */
export interface BookingFormValues {
  samples: SampleFormValues[];
  hazardClass: HazardClass;
  dispatchMode: DispatchMode;
  requestedDate: string;
  notes: string;
  /** Optional extra documents, uploaded when picked. */
  documents: FileRef[];
}

export const BOOKING_FIELDS = ['hazardClass', 'dispatchMode', 'requestedDate', 'notes'] as const;

/** What the lab offers for one material: the tests on it, each carrying its own request form. */
export interface MaterialOffer {
  key: string;
  name: string;
  tests: LabDetailTest[];
}

/** Every material of the lab's tests, grouped by product (feedback B1.1: the request form is per test). */
export function materialOffers(lab: Pick<LabDetail, 'tests'>): MaterialOffer[] {
  const groups = new Map<string, MaterialOffer>();
  for (const test of lab.tests) {
    const key = materialKey(test.product);
    const group = groups.get(key);
    if (group) group.tests.push(test);
    else groups.set(key, { key, name: test.product.trim().replace(/\s+/g, ' '), tests: [test] });
  }
  return [...groups.values()];
}

/** Whether a test asks the buyer for a request form. */
export const testOffersForm = (test: LabDetailTest | undefined) => Boolean(test?.requestForm);

/** How a test's request form is sent; null when the test needs none. One choice is used as it is. */
export function testFormMethodOf(test: LabDetailTest | undefined, chosen: RequestFormMethod): RequestFormMethod | null {
  const form = test?.requestForm;
  if (!form) return null;
  const pdf = form.mode !== 'form';
  const online = form.mode !== 'pdf' && form.fields.length > 0;
  if (pdf && online) return chosen;
  if (online) return 'form';
  return pdf ? 'pdf' : null;
}

/** A test's online-form questions, or `[]` when it has none. */
export const testFormFields = (test: LabDetailTest | undefined): readonly FormField[] => test?.requestForm?.fields ?? [];

/** A blank request-form entry for a test. */
export function blankTestForm(test: LabDetailTest | undefined): TestFormEntry {
  return { method: 'form', files: [], answers: blankAnswers(testFormFields(test)) };
}

let uidCounter = 0;
const nextUid = () => `s${Date.now().toString(36)}${(uidCounter += 1)}`;

/** A sample on `offer` with these tests, its request forms blank. */
export function blankSample(offer?: MaterialOffer, testIds: readonly string[] = []): SampleFormValues {
  const byId = new Map((offer?.tests ?? []).map((test) => [test.id, test]));
  const testForms: Record<string, TestFormEntry> = {};
  for (const id of testIds) if (byId.get(id)?.requestForm) testForms[id] = blankTestForm(byId.get(id));
  return { uid: nextUid(), name: '', grade: '', quantity: '', material: offer?.key ?? '', testIds: [...testIds], testForms };
}

/** The samples the form opens with: one per product of the tests picked on the lab page. */
export function initialSamples(offers: readonly MaterialOffer[], chosenTestIds: readonly string[]): SampleFormValues[] {
  const samples = offers.flatMap((offer) => {
    const ids = offer.tests.filter((test) => chosenTestIds.includes(test.id)).map((test) => test.id);
    return ids.length > 0 ? [blankSample(offer, ids)] : [];
  });
  return samples.length > 0 ? samples : [blankSample()];
}

export function bookingDefaults(requestedDate: string, samples: SampleFormValues[] = [blankSample()]): BookingFormValues {
  return { samples, hazardClass: 'none', dispatchMode: 'courier', requestedDate, notes: '', documents: [] };
}

/** What the form cannot know from its inputs. */
export interface BookingFormContext {
  labSiteId: string;
  offers: readonly MaterialOffer[];
  sampleFieldRules: SampleFieldRules;
  /** The lab's closed dates, `YYYY-MM-DD`. */
  holidays: readonly string[];
  /** Today in Asia/Kolkata, `YYYY-MM-DD`: the arrival date must be later. */
  today: string;
}

/** The `POST /bookings` body the inputs make (feedback B1.1: one request form per test that has one). */
export function toBookingDraft(values: BookingFormValues, context: Pick<BookingFormContext, 'labSiteId' | 'offers'>): CreateBookingBody {
  return {
    labSiteId: context.labSiteId,
    samples: values.samples.map((sample) => {
      const offer = context.offers.find((candidate) => candidate.key === sample.material);
      const byId = new Map((offer?.tests ?? []).map((test) => [test.id, test]));
      const testForms = sample.testIds.flatMap((testId) => {
        const test = byId.get(testId);
        const method = testFormMethodOf(test, sample.testForms[testId]?.method ?? 'form');
        if (!method) return [];
        const entry = sample.testForms[testId];
        return [
          {
            scopeLineId: testId,
            fileIds: method === 'pdf' ? (entry?.files ?? []).map((file) => file.id) : [],
            answers: method === 'form' ? (entry?.answers ?? {}) : undefined,
          },
        ];
      });
      return {
        name: sample.name,
        grade: textOrNull(sample.grade) ?? undefined,
        quantity: textOrNull(sample.quantity) ?? undefined,
        scopeLineIds: [...sample.testIds],
        testForms,
      };
    }),
    hazardClass: values.hazardClass,
    dispatchMode: values.dispatchMode,
    requestedDate: values.requestedDate,
    notes: textOrNull(values.notes) ?? undefined,
    documentFileIds: values.documents.map((file) => file.id),
  };
}

/** Problems with one test's request form on a sample, or null. */
function testFormErrors(test: LabDetailTest | undefined, entry: TestFormEntry | undefined): { files?: FieldError; answers?: Record<string, FieldError> } | null {
  const method = testFormMethodOf(test, entry?.method ?? 'form');
  if (!method) return null;
  if (method === 'pdf' && !entry?.files.length) return { files: { type: 'required', message: 'Attach the request form, filled in' } };
  if (method === 'form') {
    const answers = Object.fromEntries(
      Object.entries(answerErrors(testFormFields(test), entry?.answers ?? {})).map(([id, message]) => [id, { type: 'validate', message } as FieldError]),
    );
    if (Object.keys(answers).length > 0) return { answers };
  }
  return null;
}

/** Problems with one sample the form can see before sending; empty when it is ready. */
export function sampleErrors(
  sample: SampleFormValues | undefined,
  offer: MaterialOffer | undefined,
  rules: SampleFieldRules,
): { name?: FieldError; grade?: FieldError; quantity?: FieldError; testIds?: FieldError; testForms?: Record<string, { files?: FieldError; answers?: Record<string, FieldError> }> } {
  const errors: ReturnType<typeof sampleErrors> = {};
  const required = (message: string): FieldError => ({ type: 'required', message });
  if (!sample?.name.trim()) errors.name = required('Name the sample');
  for (const key of SAMPLE_FIELD_KEYS) {
    if (rules[key] === 'required' && !sample?.[key].trim()) errors[key] = required('This lab needs it');
  }
  if (!sample?.testIds.length) errors.testIds = required('Choose at least one test');
  const byId = new Map((offer?.tests ?? []).map((test) => [test.id, test]));
  const testForms: Record<string, { files?: FieldError; answers?: Record<string, FieldError> }> = {};
  for (const testId of sample?.testIds ?? []) {
    const found = testFormErrors(byId.get(testId), sample?.testForms[testId]);
    if (found) testForms[testId] = found;
  }
  if (Object.keys(testForms).length > 0) errors.testForms = testForms;
  return errors;
}

/** Field paths the API may name, so its messages land under the right input. */
export function bookingFieldPaths(values: Pick<BookingFormValues, 'samples'>, offers: readonly MaterialOffer[]): string[] {
  return [
    ...BOOKING_FIELDS,
    ...values.samples.flatMap((sample, i) => {
      const offer = offers.find((candidate) => candidate.key === sample.material);
      const byId = new Map((offer?.tests ?? []).map((test) => [test.id, test]));
      return [
        `samples.${i}.name`,
        `samples.${i}.grade`,
        `samples.${i}.quantity`,
        `samples.${i}.testIds`,
        `samples.${i}.testForms`,
        ...sample.testIds.flatMap((testId) => [
          `samples.${i}.testForms.${testId}.files`,
          `samples.${i}.testForms.${testId}.answers`,
          ...testFormFields(byId.get(testId)).map((field) => `samples.${i}.testForms.${testId}.answers.${field.id}`),
        ]),
      ];
    }),
  ];
}

/** The API names a sample's tests `scopeLineIds` and a test form's PDFs `fileIds`; the form calls them `testIds` and `files`. */
export function formPathOf(apiPath: string): string {
  return apiPath.replace(/\.scopeLineIds$/, '.testIds').replace(/(\.testForms\.[^.]+)\.fileIds$/, '$1.files');
}

/**
 * The contract's rules, plus what the form can check early: an arrival date from tomorrow that is
 * not one of the lab's holidays, the fields the lab requires, and each sample's tests and request forms.
 */
export function bookingResolver(context: BookingFormContext): Resolver<BookingFormValues, unknown, CreateBookingBody> {
  const inner = contractResolver(createBookingBodySchema, (values: BookingFormValues) => toBookingDraft(values, context));
  return async (values, ctx, options) => {
    const result = await inner(values, ctx, options);
    const extra: Record<string, unknown> = {};
    if (values.requestedDate && values.requestedDate <= context.today) {
      extra.requestedDate = { type: 'min', message: 'Pick an arrival date from tomorrow onwards.' };
    } else if (context.holidays.includes(values.requestedDate)) {
      extra.requestedDate = { type: 'validate', message: 'The lab is closed that day. Pick another date.' };
    }
    const samples: ReturnType<typeof sampleErrors>[] = [];
    values.samples.forEach((sample, i) => {
      const found = sampleErrors(sample, context.offers.find((offer) => offer.key === sample.material), context.sampleFieldRules);
      if (Object.keys(found).length > 0) samples[i] = found;
    });
    if (samples.length > 0) extra.samples = samples;
    if (Object.keys(extra).length === 0 && Object.keys(result.errors).length === 0) return result;
    const errors = { ...result.errors, ...extra };
    return { values: {}, errors } as Awaited<ReturnType<typeof inner>>;
  };
}

/** The `POST /bookings` body. */
export function toCreateBookingBody(draft: CreateBookingBody): CreateBookingBody {
  return draft;
}

/** The live estimate's input: each sample's test prices. */
export function samplePrices(values: Pick<BookingFormValues, 'samples'>, tests: readonly LabDetailTest[]): (number | null)[][] {
  const byId = new Map(tests.map((test) => [test.id, test]));
  return values.samples.map((sample) => sample.testIds.flatMap((id) => (byId.has(id) ? [byId.get(id)!.pricePaise] : [])));
}

/* ---------- auto-saved draft ---------- */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * What the booking form's draft holds: the common inputs, the uploaded documents and, per sample, its
 * typed fields, product and chosen tests. The per-test request forms (answers and filled PDFs) are
 * filled in again when the draft is restored, so the draft stays small and simple.
 */
export function toBookingDraftData(values: BookingFormValues): Record<string, unknown> {
  return {
    hazardClass: values.hazardClass,
    dispatchMode: values.dispatchMode,
    requestedDate: values.requestedDate,
    notes: values.notes,
    documents: values.documents ?? [],
    samples: (values.samples ?? []).map((sample) => ({
      name: sample.name,
      grade: sample.grade,
      quantity: sample.quantity,
      material: sample.material,
      testIds: sample.testIds,
    })),
  };
}

/** A file reference of `kind` as a draft holds it, or null. */
function fileRefOf(value: unknown, kind: FileRef['kind']): FileRef | null {
  if (!isRecord(value)) return null;
  const { id, name, sizeBytes, contentType } = value;
  if (value.kind !== kind || typeof id !== 'string' || typeof name !== 'string' || typeof contentType !== 'string') return null;
  if (typeof sizeBytes !== 'number') return null;
  return { id, kind, name, sizeBytes, contentType };
}

const savedSamples = (data: Record<string, unknown>) => (Array.isArray(data.samples) ? data.samples.filter(isRecord) : []);

/** Ids of the uploaded files a booking draft refers to, to check they can still be used before it is restored. */
export function draftFileIds(data: unknown): string[] {
  if (!isRecord(data)) return [];
  const docs = Array.isArray(data.documents) ? data.documents.map((doc: unknown) => fileRefOf(doc, 'booking_doc')) : [];
  return [...new Set(docs.flatMap((file) => (file ? [file.id] : [])))];
}

export interface RestoredBookingDraft {
  values: BookingFormValues;
  /** Questions the buyer had answered that the lab has changed or removed since (always empty now). */
  changedQuestions: string[];
  /** Names of uploaded files that are gone or already used, to upload again. */
  lostFiles: string[];
}

/**
 * Fills the booking form from a saved draft. Only known inputs of the right type come back. Left out:
 * an arrival date that is no longer after today; tests the lab no longer offers; and any uploaded
 * document not in `usableFiles` (gone, or already part of a booking). Per-test request forms are
 * filled in again.
 */
export function restoreBookingDraft(
  defaults: BookingFormValues,
  data: unknown,
  offers: readonly MaterialOffer[],
  today: string,
  usableFiles: ReadonlySet<string> = new Set(),
): RestoredBookingDraft {
  const values: BookingFormValues = { ...defaults, samples: defaults.samples.map((sample) => ({ ...sample })) };
  const lostFiles: string[] = [];
  if (!isRecord(data)) return { values, changedQuestions: [], lostFiles };
  const saved = data;
  const usable = (file: FileRef | null) => {
    if (file && !usableFiles.has(file.id)) lostFiles.push(file.name);
    return file && usableFiles.has(file.id) ? file : null;
  };

  if (typeof saved.notes === 'string') values.notes = saved.notes;
  if ((HAZARD_CLASSES as readonly unknown[]).includes(saved.hazardClass)) values.hazardClass = saved.hazardClass as HazardClass;
  if ((DISPATCH_MODES as readonly unknown[]).includes(saved.dispatchMode)) values.dispatchMode = saved.dispatchMode as DispatchMode;
  if (typeof saved.requestedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.requestedDate) && saved.requestedDate > today) {
    values.requestedDate = saved.requestedDate;
  }

  const samples = savedSamples(saved).slice(0, MAX_SAMPLES_PER_BOOKING).map((entry) => {
    const offer = offers.find((candidate) => candidate.key === entry.material);
    const testIds =
      offer && Array.isArray(entry.testIds)
        ? entry.testIds.filter((id): id is string => typeof id === 'string' && offer.tests.some((test) => test.id === id))
        : [];
    const sample = blankSample(offer, testIds);
    for (const key of ['name', 'grade', 'quantity'] as const) if (typeof entry[key] === 'string') sample[key] = entry[key];
    return sample;
  });
  if (samples.length > 0) values.samples = samples;
  const documents = Array.isArray(saved.documents) ? saved.documents.map((doc: unknown) => fileRefOf(doc, 'booking_doc')) : [];
  values.documents = documents.flatMap((doc) => usable(doc) ?? []).slice(0, 10);
  return { values, changedQuestions: [], lostFiles };
}

/* ---------- reject ---------- */

export interface RejectFormValues {
  reason: RejectReason;
  note: string;
}

export const REJECT_DEFAULTS: RejectFormValues = { reason: 'no_capacity', note: '' };

export const rejectResolver = contractResolver(rejectBookingBodySchema, (values: RejectFormValues) => ({
  reason: values.reason,
  note: textOrNull(values.note) ?? undefined,
}));

/* ---------- cancel ---------- */

export interface CancelFormValues {
  reason: string;
}

export const cancelResolver = contractResolver(cancelBookingBodySchema, (values: CancelFormValues) => ({ reason: values.reason }));
