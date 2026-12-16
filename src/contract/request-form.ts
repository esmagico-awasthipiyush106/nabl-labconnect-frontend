// GENERATED FILE. Do not edit.
// Source: nabl-labconnect-backend/src/contract. Change it there, then run `pnpm contract:sync`.

/**
 * A lab's online test request form: the questions the lab asks (like a Google
 * Form), the answers a buyer sends with a booking, and the check both sides run.
 */
import { z } from 'zod';
import { FORM_FIELD_TYPES, REQUEST_FORM_MODES, type FormFieldType, type RequestFormMode } from './enums';

export const requestFormModeSchema = z.enum(REQUEST_FORM_MODES);
export const formFieldTypeSchema = z.enum(FORM_FIELD_TYPES);

export const MAX_FORM_FIELDS = 50;
export const MAX_FORM_OPTIONS = 50;
/** Longest answer to a text question. */
export const MAX_FORM_ANSWER_LENGTH = 2000;

/** Question types whose answer is picked from `options`. */
export const CHOICE_FIELD_TYPES: readonly FormFieldType[] = ['select', 'radio', 'checkboxes'];
export const isChoiceField = (type: FormFieldType): boolean => CHOICE_FIELD_TYPES.includes(type);

const optionSchema = z.string().trim().min(1).max(200);

/**
 * Names an object already has (`constructor`, `toString`, `__proto__`, ...). A question with such an
 * id would read the object's own property as its answer, so these ids are refused.
 */
const RESERVED_IDS = new Set(Object.getOwnPropertyNames(Object.prototype));

/** The answer to question `id`, never a property every object has. */
export const answerTo = (answers: RequestFormAnswers, id: string): RequestFormAnswers[string] | undefined =>
  Object.hasOwn(answers, id) ? answers[id] : undefined;

/** True for a real calendar date written `YYYY-MM-DD`: `2026-02-31` is not one. */
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** One question. `id` is stable across edits so answers stay matched to it. */
export const formFieldSchema = z
  .object({
    id: z
      .string()
      .regex(/^[a-z][a-z0-9_-]{0,39}$/, 'Start with a lowercase letter; use up to 40 lowercase letters, digits, - or _')
      .refine((id) => !RESERVED_IDS.has(id), 'This id is reserved; pick another'),
    label: z.string().trim().min(1).max(200),
    type: formFieldTypeSchema,
    required: z.boolean(),
    help: z.string().trim().max(500).optional(),
    /** Choices for `select`, `radio` and `checkboxes`; absent for the other types. */
    options: z.array(optionSchema).min(1, 'Add at least one option').max(MAX_FORM_OPTIONS).optional(),
  })
  .superRefine((field, ctx) => {
    const choice = isChoiceField(field.type);
    if (choice && !field.options) ctx.addIssue({ code: 'custom', path: ['options'], message: 'Add at least one option' });
    if (!choice && field.options) ctx.addIssue({ code: 'custom', path: ['options'], message: 'Only choice questions have options' });
    if (field.options && new Set(field.options).size !== field.options.length)
      ctx.addIssue({ code: 'custom', path: ['options'], message: 'Options must be unique' });
  });
export type FormField = z.infer<typeof formFieldSchema>;

/** The questions of one form, in order. */
export const requestFormFieldsSchema = z
  .array(formFieldSchema)
  .max(MAX_FORM_FIELDS)
  .refine((fields) => new Set(fields.map((f) => f.id)).size === fields.length, { message: 'Question ids must be unique' });
export type RequestFormFields = z.infer<typeof requestFormFieldsSchema>;

/** A buyer's answers by question id: text for most types, a list for `checkboxes`. */
export const requestFormAnswersSchema = z.record(
  z.string().max(40),
  z.union([z.string().max(MAX_FORM_ANSWER_LENGTH), z.array(z.string().max(200)).max(MAX_FORM_OPTIONS)]),
);
export type RequestFormAnswers = z.infer<typeof requestFormAnswersSchema>;

/* ---------- materials ---------- */

/**
 * A material is the "product or material" a test runs on (`LabTest.product`). Its key ignores
 * case and repeated spaces, so "TMT  Bars" and "tmt bars" are one material. Used to keep every test
 * of a single sample on the same product.
 */
export function materialKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** One answered question as stored on the booking: a copy, so later form edits do not change it. */
export const requestFormResponseSchema = z.object({
  label: z.string(),
  type: formFieldTypeSchema,
  /** `''` or `[]` when an optional question was left empty. */
  answer: z.union([z.string(), z.array(z.string())]),
});
export type RequestFormResponse = z.infer<typeof requestFormResponseSchema>;

/**
 * The form every lab starts with until it saves its own. It asks what the booking form does not
 * (item, batch, sample count and date are asked there already).
 */
export const DEFAULT_REQUEST_FORM_FIELDS: RequestFormFields = [
  { id: 'customer_name', label: 'Customer / organisation name', type: 'short_text', required: true },
  { id: 'contact_person', label: 'Contact person', type: 'short_text', required: true },
  { id: 'phone', label: 'Phone', type: 'short_text', required: true },
  {
    id: 'sample_description',
    label: 'Sample description',
    type: 'long_text',
    required: true,
    help: 'Material, make, size and any markings on the sample.',
  },
  {
    id: 'sample_condition',
    label: 'Sample condition',
    type: 'select',
    required: true,
    options: ['Good', 'Damaged', 'Sealed'],
  },
  {
    id: 'purpose',
    label: 'Purpose of testing',
    type: 'radio',
    required: true,
    options: ['Compliance', 'R&D', 'Export', 'Other'],
  },
  { id: 'test_standard', label: 'Test standard / method required', type: 'short_text', required: false },
  {
    id: 'leftover_sample',
    label: 'Leftover sample after testing',
    type: 'radio',
    required: true,
    options: ['Return to me', 'Dispose'],
  },
  { id: 'remarks', label: 'Remarks', type: 'long_text', required: false },
];

export interface FormAnswerIssue {
  /** The question id. */
  fieldId: string;
  message: string;
}

const isBlank = (answer: unknown): boolean =>
  answer === undefined || (typeof answer === 'string' && answer.trim() === '') || (Array.isArray(answer) && answer.length === 0);

/** Checks answers against the questions. Empty list when they are fine. */
export function checkRequestFormAnswers(fields: RequestFormFields, answers: RequestFormAnswers): FormAnswerIssue[] {
  const issues: FormAnswerIssue[] = [];
  const known = new Set(fields.map((f) => f.id));
  for (const id of Object.keys(answers)) {
    if (!known.has(id)) issues.push({ fieldId: id, message: 'Not a question of this form' });
  }
  for (const field of fields) {
    const answer = answerTo(answers, field.id);
    if (isBlank(answer)) {
      if (field.required) issues.push({ fieldId: field.id, message: 'Answer this question' });
      continue;
    }
    const message = answerProblem(field, answer as string | string[]);
    if (message) issues.push({ fieldId: field.id, message });
  }
  return issues;
}

function answerProblem(field: FormField, answer: string | string[]): string | null {
  if (field.type === 'checkboxes') {
    if (!Array.isArray(answer)) return 'Pick from the options';
    if (new Set(answer).size !== answer.length) return 'Pick each option once';
    return answer.every((a) => field.options?.includes(a)) ? null : 'Pick from the options';
  }
  if (Array.isArray(answer)) return 'Expected a single answer';
  const value = answer.trim();
  switch (field.type) {
    case 'number':
      return /^-?\d+(\.\d+)?$/.test(value) ? null : 'Enter a number';
    case 'date':
      return isCalendarDate(value) ? null : 'Enter a date';
    case 'select':
    case 'radio':
      return field.options?.includes(value) ? null : 'Pick one of the options';
    case 'short_text':
      return value.length <= 200 ? null : 'Keep it under 200 characters';
    default:
      return null;
  }
}

/** The copy kept on the booking: every question with its answer, trimmed. */
export function toRequestFormResponses(fields: RequestFormFields, answers: RequestFormAnswers): RequestFormResponse[] {
  return fields.map((f) => {
    const answer = answerTo(answers, f.id);
    if (f.type === 'checkboxes') return { label: f.label, type: f.type, answer: Array.isArray(answer) ? answer : [] };
    return { label: f.label, type: f.type, answer: typeof answer === 'string' ? answer.trim() : '' };
  });
}

/* ---------- a test's request form (LabConnect feedback B1.1/B1.2) ---------- */

/** A test's stored request-form config (`scope_lines.request_form`); its PDF templates live as attachments. */
export interface TestRequestFormConfig {
  mode: RequestFormMode;
  fields: RequestFormFields;
}

/** Reads a test's stored request-form JSON; `null` when the test has no request form. */
export function testRequestFormConfigOf(stored: unknown): TestRequestFormConfig | null {
  if (stored === null || stored === undefined) return null;
  const obj = stored as { mode?: unknown; fields?: unknown };
  const mode = requestFormModeSchema.safeParse(obj.mode);
  if (!mode.success) return null;
  const fields = requestFormFieldsSchema.safeParse(obj.fields ?? []);
  return { mode: mode.data, fields: fields.success ? fields.data : [] };
}

/**
 * What a buyer can send for a test: a filled PDF (when the mode allows it), the online form (when
 * the mode allows it and it has questions), or neither (the test has no request form).
 */
export function offeredTestForm(config: TestRequestFormConfig | null): { pdf: boolean; form: RequestFormFields | null } {
  if (!config) return { pdf: false, form: null };
  return {
    pdf: config.mode !== 'form',
    form: config.mode !== 'pdf' && config.fields.length > 0 ? config.fields : null,
  };
}
