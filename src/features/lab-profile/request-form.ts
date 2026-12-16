import {
  DEFAULT_REQUEST_FORM_FIELDS,
  isChoiceField,
  type FileRef,
  type FormField,
  type FormFieldType,
  type LabTest,
  type RequestFormMode,
  type TestRequestFormInput,
} from '@/contract';
import { textOrNull } from '@/lib/forms';

/* ---------- a test's request form (feedback B1.1/B1.2), edited under Edit Test ---------- */

/** The request-form mode in the Edit Test modal; `none` means the test has no request form. */
export type TestFormMode = 'none' | RequestFormMode;

export const REQUEST_FORM_MODE_CHOICE: { value: TestFormMode; label: string }[] = [
  { value: 'none', label: 'No request form' },
  { value: 'pdf', label: 'PDF only' },
  { value: 'form', label: 'Online form' },
  { value: 'both', label: 'Both' },
];

export const FIELD_TYPE_LABEL: Record<FormFieldType, string> = {
  short_text: 'Short answer',
  long_text: 'Paragraph',
  number: 'Number',
  date: 'Date',
  select: 'Dropdown',
  radio: 'Multiple choice',
  checkboxes: 'Checkboxes',
};

/** One question as the builder edits it. `fieldId` is the stored id. */
export interface QuestionValues {
  fieldId: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  help: string;
  /** Choices, one per line. */
  optionsText: string;
}

/** A test's request form as the Edit Test modal holds it. Templates upload as they are picked. */
export interface TestFormValues {
  mode: TestFormMode;
  questions: QuestionValues[];
  /** The test's PDF templates (buyers download, fill and re-upload). */
  templates: FileRef[];
}

export function toQuestionValues(field: FormField): QuestionValues {
  return {
    fieldId: field.id,
    label: field.label,
    type: field.type,
    required: field.required,
    help: field.help ?? '',
    optionsText: (field.options ?? []).join('\n'),
  };
}

/** The default questions, to start a test's online form. */
export const defaultQuestions = (): QuestionValues[] => DEFAULT_REQUEST_FORM_FIELDS.map(toQuestionValues);

/** A test's request form as the modal opens it: from the saved test, or empty (no form). */
export function testFormDefaults(test?: LabTest): TestFormValues {
  const form = test?.requestForm ?? null;
  return {
    mode: form ? form.mode : 'none',
    questions: form && form.fields.length > 0 ? form.fields.map(toQuestionValues) : defaultQuestions(),
    templates: form ? form.templates : [],
  };
}

/** A new question with an id none of the others has. */
export function newQuestion(existing: readonly QuestionValues[]): QuestionValues {
  const taken = new Set(existing.map((q) => q.fieldId));
  let n = existing.length + 1;
  while (taken.has(`q${n}`)) n += 1;
  return { fieldId: `q${n}`, label: '', type: 'short_text', required: false, help: '', optionsText: '' };
}

const optionsOf = (text: string) => [
  ...new Set(
    text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  ),
];

export function toFormField(q: QuestionValues): FormField {
  return {
    id: q.fieldId,
    label: q.label.trim(),
    type: q.type,
    required: q.required,
    help: textOrNull(q.help) ?? undefined,
    options: isChoiceField(q.type) ? optionsOf(q.optionsText) : undefined,
  };
}

/**
 * The `requestForm` for `POST`/`PATCH /lab/tests` (feedback B1.1), or `null` when the test has no
 * request form. The templates are already-uploaded attachments; the backend claims them on save.
 */
export function toTestRequestFormInput(values: TestFormValues): TestRequestFormInput | null {
  if (values.mode === 'none') return null;
  return {
    mode: values.mode,
    fields: values.mode === 'pdf' ? [] : values.questions.map(toFormField),
    templateFileIds: values.templates.map((file) => file.id),
  };
}
