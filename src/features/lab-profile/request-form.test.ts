import { describe, expect, it } from 'vitest';
import { testRequestFormInputSchema, type LabTest } from '@/contract';
import { testFormDefaults, toTestRequestFormInput, type TestFormValues } from './request-form';

const template = { id: '3e1f5a0e-6f0f-4d5e-9d53-0d6f1f7f3a44', kind: 'request_form_template' as const, name: 'trf.pdf', sizeBytes: 10, contentType: 'application/pdf' };

const test = (requestForm: LabTest['requestForm']): LabTest => ({
  id: '0b8f5a0e-6f0f-4d5e-9d53-0d6f1f7f3a11',
  discipline: 'Mechanical',
  product: 'Reinforcement - Steel',
  parameter: 'Tensile strength',
  method: 'IS 1786',
  range: null,
  pricePaise: 180_000,
  tatDays: 3,
  minQty: null,
  sampleConditions: null,
  isActive: true,
  isAccredited: true,
  nablProduct: null,
  requestForm,
});

describe("a test's request form (Edit Test)", () => {
  it('opens with no request form for a test that has none', () => {
    const values = testFormDefaults(test(null));
    expect(values.mode).toBe('none');
    expect(values.templates).toEqual([]);
    expect(toTestRequestFormInput(values)).toBeNull();
  });

  it('opens from a saved form and builds a body the contract accepts', () => {
    const values = testFormDefaults(test({ mode: 'both', fields: [{ id: 'po', label: 'PO number', type: 'short_text', required: true }], templates: [template] }));
    expect(values.mode).toBe('both');
    expect(values.templates).toEqual([template]);
    const input = toTestRequestFormInput(values);
    expect(input).toEqual({ mode: 'both', fields: [{ id: 'po', label: 'PO number', type: 'short_text', required: true, options: undefined }], templateFileIds: [template.id] });
    expect(testRequestFormInputSchema.safeParse(input).success).toBe(true);
  });

  it('drops the questions for a PDF-only form', () => {
    const values: TestFormValues = { mode: 'pdf', questions: [{ fieldId: 'po', label: 'PO', type: 'short_text', required: true, help: '', optionsText: '' }], templates: [template] };
    expect(toTestRequestFormInput(values)).toEqual({ mode: 'pdf', fields: [], templateFileIds: [template.id] });
  });

  it('refuses an online form with no question', () => {
    const values: TestFormValues = { mode: 'form', questions: [], templates: [] };
    expect(testRequestFormInputSchema.safeParse(toTestRequestFormInput(values)).success).toBe(false);
  });
});
