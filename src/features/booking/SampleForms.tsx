'use client';

import { Controller, useFieldArray, useWatch, type Control, type FieldErrors, type UseFormSetValue } from 'react-hook-form';
import { MAX_REQUEST_FORM_PDFS, MAX_SAMPLES_PER_BOOKING, type CreateBookingBody, type LabDetailTest, type SampleFieldRules } from '@/contract';
import { AccordionItem, Button, Checkbox, Chip, Field, FieldGrid, FormError, Icon, Input, SegmentedControl, Select } from '@/components/ui';
import { FileRow } from '@/features/files/FileRow';
import { UploadedFileList } from '@/features/files/UploadedFiles';
import { RequestFormFields } from '@/features/request-form/RequestFormFields';
import { formatINR, plural } from '@/lib/format';
import { blankSample, blankTestForm, sampleErrors, testFormFields, testFormMethodOf, testOffersForm, type BookingFormValues, type MaterialOffer } from './forms';

type FormControl = Control<BookingFormValues, unknown, CreateBookingBody>;
type SampleErrors = NonNullable<FieldErrors<BookingFormValues>['samples']>[number];

interface SampleFormsProps {
  control: FormControl;
  setValue: UseFormSetValue<BookingFormValues>;
  offers: readonly MaterialOffer[];
  rules: SampleFieldRules;
  errors: FieldErrors<BookingFormValues>['samples'];
  labName: string;
  disabled: boolean;
  /** Told when a filled PDF starts and ends uploading. */
  onUploading: (uploading: boolean) => void;
  /** The sample open, by index; null when all are closed. */
  open: number | null;
  onOpen: (index: number | null) => void;
  /** "Done": check this sample, close it and open the next one still to fill in. */
  onDone: (index: number) => void;
}

/**
 * The samples of the booking, one accordion item each: name, grade and quantity, the product and
 * its tests, and the lab's request form for that product. "Add a sample" starts a new one on the
 * same product and tests as the last, the common case of several pieces of one material.
 */
export function SampleForms({ control, setValue, offers, rules, errors, labName, disabled, onUploading, open, onOpen, onDone }: SampleFormsProps) {
  const { fields, append, remove } = useFieldArray({ control, name: 'samples', keyName: 'key' });
  const samples = useWatch({ control, name: 'samples' });

  const add = () => {
    const last = samples?.[samples.length - 1];
    const offer = offers.find((candidate) => candidate.key === last?.material);
    append(blankSample(offer, last?.testIds ?? []));
    onOpen(fields.length);
  };

  return (
    <div className="grid gap-[10px]">
      {fields.map((item, index) => {
        const sample = samples?.[index];
        const offer = offers.find((candidate) => candidate.key === sample?.material);
        const failed = Boolean(errors?.[index]);
        const ready = !failed && Object.keys(sampleErrors(sample, offer, rules)).length === 0;
        const sub = offer ? `${offer.name} · ${plural(sample?.testIds.length ?? 0, 'test')}` : 'Choose the product and its tests';
        return (
          <AccordionItem
            key={item.key}
            title={sample?.name.trim() || `Sample ${index + 1}`}
            sub={sub}
            open={open === index}
            onToggle={() => onOpen(open === index ? null : index)}
            aside={
              failed ? (
                <Chip tone="bad">Needs attention</Chip>
              ) : ready ? (
                <Chip tone="good">
                  <Icon name="check" size={14} /> Done
                </Chip>
              ) : (
                <Chip>To fill in</Chip>
              )
            }
          >
            <SampleForm
              control={control}
              setValue={setValue}
              index={index}
              offers={offers}
              rules={rules}
              errors={errors?.[index]}
              labName={labName}
              disabled={disabled}
              onUploading={onUploading}
            />
            <div className="mt-[14px] flex flex-wrap gap-2">
              <Button disabled={disabled} onClick={() => onDone(index)}>
                Done
              </Button>
              {fields.length > 1 ? (
                <Button
                  variant="danger"
                  disabled={disabled}
                  onClick={() => {
                    remove(index);
                    onOpen(null);
                  }}
                >
                  Remove sample
                </Button>
              ) : null}
            </div>
          </AccordionItem>
        );
      })}
      <div>
        <Button disabled={disabled || fields.length >= MAX_SAMPLES_PER_BOOKING} onClick={add}>
          + Add a sample
        </Button>
        <span className="ml-3 text-[13px] text-muted">
          {fields.length >= MAX_SAMPLES_PER_BOOKING
            ? `A booking takes up to ${MAX_SAMPLES_PER_BOOKING} samples.`
            : 'Each sample gets its own tests, request form and report.'}
        </span>
      </div>
    </div>
  );
}

function SampleForm({
  control,
  setValue,
  index,
  offers,
  rules,
  errors,
  labName,
  disabled,
  onUploading,
}: {
  control: FormControl;
  setValue: UseFormSetValue<BookingFormValues>;
  index: number;
  offers: readonly MaterialOffer[];
  rules: SampleFieldRules;
  errors: SampleErrors | undefined;
  labName: string;
  disabled: boolean;
  onUploading: (uploading: boolean) => void;
}) {
  const sample = useWatch({ control, name: `samples.${index}` });
  const offer = offers.find((candidate) => candidate.key === sample?.material);
  const label = (key: 'grade' | 'quantity', text: string) => ({ label: text, optional: rules[key] !== 'required' });

  // A new product: its own tests and its own request forms, so all start empty.
  const pickProduct = (key: string) => {
    setValue(`samples.${index}.material`, key);
    setValue(`samples.${index}.testIds`, []);
    setValue(`samples.${index}.testForms`, {});
  };
  const toggleTest = (id: string) => {
    const ids = sample?.testIds ?? [];
    const on = ids.includes(id);
    setValue(`samples.${index}.testIds`, on ? ids.filter((x) => x !== id) : [...ids, id], { shouldValidate: Boolean(errors?.testIds) });
    // Start a blank request-form entry for a newly chosen test that offers one.
    const test = offer?.tests.find((candidate) => candidate.id === id);
    if (!on && test?.requestForm && !sample?.testForms?.[id]) setValue(`samples.${index}.testForms.${id}`, blankTestForm(test));
  };
  // The chosen tests that ask the buyer for a request form (feedback B1.1).
  const formTests = (offer?.tests ?? []).filter((test) => (sample?.testIds.includes(test.id) ?? false) && testOffersForm(test));

  return (
    <div className="grid gap-[14px]">
      <FieldGrid>
        <Field label="Sample name" error={errors?.name?.message}>
          <Controller
            control={control}
            name={`samples.${index}.name`}
            render={({ field }) => <Input placeholder="TMT bars, 16 mm" disabled={disabled} {...field} />}
          />
        </Field>
        <Field {...label('grade', 'Material grade')} error={errors?.grade?.message}>
          <Controller
            control={control}
            name={`samples.${index}.grade`}
            render={({ field }) => <Input placeholder="Fe 550D" disabled={disabled} {...field} />}
          />
        </Field>
        <Field {...label('quantity', 'Quantity')} className="col-span-full" error={errors?.quantity?.message}>
          <Controller
            control={control}
            name={`samples.${index}.quantity`}
            render={({ field }) => (
              <Input placeholder={offer?.tests.find((test) => sample?.testIds.includes(test.id))?.minQty ?? '3 pieces × 600 mm'} disabled={disabled} {...field} />
            )}
          />
        </Field>
        <Field label="Product" hint="All of a sample’s tests are on one product." className="col-span-full">
          <Select value={sample?.material ?? ''} disabled={disabled} onChange={(event) => pickProduct(event.target.value)}>
            <option value="">Choose…</option>
            {offers.map((candidate) => (
              <option key={candidate.key} value={candidate.key}>
                {candidate.name}
              </option>
            ))}
          </Select>
        </Field>
      </FieldGrid>
      {offer ? (
        <fieldset className="m-0 grid gap-2 border-0 p-0">
          <legend className="mb-1 text-[14px] font-medium">Tests</legend>
          {offer.tests.map((test) => (
            <Checkbox key={test.id} checked={sample?.testIds.includes(test.id) ?? false} disabled={disabled} onChange={() => toggleTest(test.id)}>
              <span className="font-medium">{test.parameter}</span>{' '}
              {test.isAccredited ? null : <Chip tone="warn">Non-accredited</Chip>}
              <span className="block text-[13px] text-muted">
                {test.method} · {test.pricePaise === null ? 'price on request' : formatINR(test.pricePaise)} · {plural(test.tatDays, 'day')}
              </span>
            </Checkbox>
          ))}
          <FormError className="mt-0">{errors?.testIds?.message ?? null}</FormError>
        </fieldset>
      ) : null}
      {formTests.length > 0 ? (
        <div className="grid gap-[16px] border-t border-line pt-[14px]">
          <h4 className="m-0 text-[15px] font-semibold">Test request forms</h4>
          <p className="m-0 text-[13px] text-muted">{labName} asks for a request form for {plural(formTests.length, 'of your chosen test')}.</p>
          {formTests.map((test) => (
            <TestRequestForm
              key={test.id}
              control={control}
              index={index}
              test={test}
              errors={errors?.testForms?.[test.id] as { files?: { message?: string }; answers?: Record<string, { message?: string } | undefined> } | undefined}
              labName={labName}
              disabled={disabled}
              onUploading={onUploading}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** One chosen test's request form on a sample (feedback B1.1): the online form, the filled PDF, or a choice of both. */
function TestRequestForm({
  control,
  index,
  test,
  errors,
  labName,
  disabled,
  onUploading,
}: {
  control: FormControl;
  index: number;
  test: LabDetailTest;
  errors: { files?: { message?: string }; answers?: Record<string, { message?: string } | undefined> } | undefined;
  labName: string;
  disabled: boolean;
  onUploading: (uploading: boolean) => void;
}) {
  const chosen = useWatch({ control, name: `samples.${index}.testForms.${test.id}.method` }) ?? 'form';
  const method = testFormMethodOf(test, chosen);
  const fields = testFormFields(test);
  const templates = test.requestForm?.templates ?? [];
  const answerErrors = errors?.answers ?? {};
  return (
    <div className="grid gap-[12px] rounded-lg border border-line p-[14px]">
      <div className="text-[14px] font-medium">{test.parameter}</div>
      {method === null ? null : test.requestForm && test.requestForm.mode === 'both' ? (
        <Field label="How to send it" hint={`${labName} takes either one.`}>
          <Controller
            control={control}
            name={`samples.${index}.testForms.${test.id}.method`}
            render={({ field }) => (
              <SegmentedControl
                options={[
                  { value: 'form', label: 'Fill in online' },
                  { value: 'pdf', label: 'Upload filled PDF' },
                ]}
                value={field.value ?? 'form'}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
      ) : null}
      {method === 'form' && fields.length > 0 ? (
        <Controller
          control={control}
          name={`samples.${index}.testForms.${test.id}.answers`}
          render={({ field }) => (
            <RequestFormFields
              fields={fields}
              value={field.value ?? {}}
              onChange={field.onChange}
              errors={Object.fromEntries(Object.entries(answerErrors).map(([id, e]) => [id, e?.message]))}
              disabled={disabled}
            />
          )}
        />
      ) : null}
      {method === 'pdf' ? (
        <>
          <p className="m-0 text-[14px] text-muted">
            Download {templates.length > 1 ? "the lab's request forms" : "the lab's request form"}, fill {templates.length > 1 ? 'them' : 'it'} in for this
            sample, and upload the filled {plural(templates.length || 1, 'copy')} (up to {MAX_REQUEST_FORM_PDFS}).
          </p>
          {templates.map((pdf) => (
            <FileRow key={pdf.id} file={pdf} label="The lab’s request form" />
          ))}
          <Field label="Filled request form" error={errors?.files?.message}>
            <Controller
              control={control}
              name={`samples.${index}.testForms.${test.id}.files`}
              render={({ field }) => (
                <UploadedFileList
                  kind="test_request_form"
                  value={field.value ?? []}
                  onChange={field.onChange}
                  kinds={['pdf']}
                  maxFiles={MAX_REQUEST_FORM_PDFS}
                  disabled={disabled}
                  onUploading={onUploading}
                />
              )}
            />
          </Field>
        </>
      ) : null}
    </div>
  );
}
