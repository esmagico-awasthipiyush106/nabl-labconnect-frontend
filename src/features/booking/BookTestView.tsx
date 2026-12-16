'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch, type Path } from 'react-hook-form';
import { DISPATCH_MODES, HAZARD_CLASSES, type Draft, type LabDetail } from '@/contract';
import {
  Button,
  ButtonLink,
  EmptyState,
  ErrorState,
  Field,
  FieldGrid,
  FormError,
  Icon,
  Input,
  KeyValue,
  Loading,
  PageHeader,
  Panel,
  PanelBody,
  PanelHeader,
  SegmentedControl,
  Select,
  Textarea,
  TwoColumn,
  useToast,
} from '@/components/ui';
import { DraftStatus, RestoredDraftBanner } from '@/features/drafts/DraftNotices';
import { useAutoSave, useDiscardDraft, useDraft, useForgetDraft } from '@/features/drafts/hooks';
import { discardUpload, UploadedFileList } from '@/features/files/UploadedFiles';
import { useLabDetail } from '@/features/search/hooks';
import { labHref, parseTestIds, selectedTests } from '@/features/search/lab';
import { applyApiError, errorMessage } from '@/lib/forms';
import { addDays, formatBps, formatDate, formatINR, plural, todayInKolkata } from '@/lib/format';
import { estimateBooking } from './estimate';
import { useFeeRates } from './rates';
import {
  bookingDefaults,
  bookingFieldPaths,
  bookingResolver,
  draftFileIds,
  formPathOf,
  initialSamples,
  materialOffers,
  restoreBookingDraft,
  sampleErrors,
  samplePrices,
  toBookingDraftData,
  type BookingFormValues,
} from './forms';
import { SampleForms } from './SampleForms';
import { useCreateBooking, useUsableFiles } from './hooks';
import { DISPATCH_MODE_CHOICE, HAZARD_LABEL } from './labels';

function EstimatePanel({ prices, children }: { prices: readonly (readonly (number | null)[])[]; children: React.ReactNode }) {
  const live = useFeeRates();
  const rates = live.live ? live.rates : undefined;
  // Each sample is priced on its own, as the API does; the booking's amounts are their sums.
  const estimates = prices.filter((tests) => tests.length > 0).map((tests) => estimateBooking(tests, 1, rates));
  const sum = (pick: (amounts: (typeof estimates)[number]['amounts']) => number) => estimates.reduce((total, e) => total + pick(e.amounts), 0);
  const shownRates = estimates[0]?.rates ?? estimateBooking([0], 1, rates).rates;
  const unpriced = estimates.reduce((total, e) => total + e.unpricedCount, 0);
  return (
    <Panel className="sticky top-[calc(74px+env(safe-area-inset-top,0px))] max-[980px]:static">
      <PanelHeader>
        <h2>Estimate</h2>
      </PanelHeader>
      <PanelBody>
        <div aria-live="polite">
          <KeyValue
            layout="amounts"
            className="my-0"
            items={[
              { label: `Tests, ${plural(estimates.length, 'sample')}`, value: formatINR(sum((a) => a.testsPaise)) },
              { label: `GST on tests (${formatBps(shownRates.gstRateBps)})`, value: formatINR(sum((a) => a.gstPaise)) },
              {
                label: `Platform fee (${formatBps(shownRates.platformFeeRateBps)}) + GST`,
                value: formatINR(sum((a) => a.platformFeePaise + a.platformFeeGstPaise)),
              },
              { label: 'Total', value: formatINR(sum((a) => a.totalPaise)), strong: true },
            ]}
          />
        </div>
        {unpriced ? (
          <p className="mt-[10px] text-[13px] text-warn">
            {unpriced === 1 ? 'One test is' : `${unpriced} tests are`} “price on request” and not in this total. The lab sets the
            price when it accepts, and you see it before paying.
          </p>
        ) : null}
        {children}
        <p className="mt-[10px] text-[13px] text-muted">
          No payment now. The lab accepts or turns down each sample; you pay once for the samples it accepts. Tax and fee are
          shown at the platform’s current rates; the exact amounts are fixed when the request is sent.
        </p>
      </PanelBody>
    </Panel>
  );
}

/**
 * Loads the buyer's auto-saved draft for this lab first, so the form opens already filled in, and
 * checks that the files it uploaded can still be used.
 */
function BookingFormWithDraft({ lab, chosenTestIds }: { lab: LabDetail; chosenTestIds: readonly string[] }) {
  const draft = useDraft('booking_request', lab.id);
  const fileIds = useMemo(() => draftFileIds(draft.data?.data), [draft.data]);
  const files = useUsableFiles(fileIds, !draft.isPending && fileIds.length > 0);
  // Without the draft (still loading, or the API failed) the form waits, then opens empty.
  if (draft.isPending || files.pending) return <Loading />;
  return <BookingForm lab={lab} chosenTestIds={chosenTestIds} draft={draft.data ?? null} usableFiles={files.usable} />;
}

/** The first arrival date from three days on that is not one of the lab's holidays. */
function firstOpenDate(today: string, holidays: readonly string[]): string {
  let date = addDays(today, 3);
  for (let i = 0; i < 60 && holidays.includes(date); i += 1) date = addDays(date, 1);
  return date;
}

function BookingForm({
  lab,
  chosenTestIds,
  draft,
  usableFiles,
}: {
  lab: LabDetail;
  chosenTestIds: readonly string[];
  draft: Draft | null;
  usableFiles: ReadonlySet<string>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const today = todayInKolkata();
  // Every product of the lab, with its tests and the request form the lab asks for it.
  const offers = useMemo(() => materialOffers(lab), [lab]);
  const fresh = () => bookingDefaults(firstOpenDate(today, lab.holidays), initialSamples(offers, chosenTestIds));
  // Read once: later saves of the draft must not refill the form.
  const [restored, setRestored] = useState(() =>
    draft ? { ...restoreBookingDraft(fresh(), draft.data, offers, today, usableFiles), savedAt: draft.updatedAt } : null,
  );
  // Files being uploaded: the request waits for them.
  const [uploads, setUploads] = useState(0);
  const onUploading = (uploading: boolean) => setUploads((n) => n + (uploading ? 1 : -1));
  const resolver = useMemo(
    () => bookingResolver({ labSiteId: lab.id, offers, sampleFieldRules: lab.sampleFieldRules, holidays: lab.holidays, today }),
    [lab.id, lab.sampleFieldRules, lab.holidays, offers, today],
  );
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    reset,
    trigger,
    formState: { errors },
  } = useForm({ resolver, defaultValues: restored?.values ?? fresh() });

  /** The first sample after `after` (then from the start) that is not ready yet. */
  const nextToFill = (after: number): number | null => {
    const samples = getValues('samples');
    const open = samples.flatMap((sample, i) =>
      Object.keys(sampleErrors(sample, offers.find((offer) => offer.key === sample.material), lab.sampleFieldRules)).length > 0 ? [i] : [],
    );
    return open.find((i) => i > after) ?? open[0] ?? null;
  };
  // One sample open at a time: the first one still to fill in.
  const [openSample, setOpenSample] = useState<number | null>(() => nextToFill(-1));
  const doneWithSample = async (index: number) => {
    if (await trigger(`samples.${index}`)) setOpenSample(nextToFill(index));
  };

  const [formError, setFormError] = useState<string | null>(null);
  const forgetDraft = useForgetDraft('booking_request', lab.id);
  const create = useCreateBooking();

  const submit = handleSubmit(
    (body) => {
      setFormError(null);
      create.mutate(body, {
        onSuccess: (created) => {
          forgetDraft();
          toast(`Request sent to ${lab.name}`);
          router.push(`/bookings/${created.id}`);
        },
        onError: (error) => {
          const paths = bookingFieldPaths(getValues(), offers) as Path<BookingFormValues>[];
          setFormError(applyApiError(error, (path, value) => setError(formPathOf(path) as Path<BookingFormValues>, value), paths));
        },
      });
    },
    (invalid) => {
      // Open the first sample with a problem, so the buyer sees it.
      const samples = (invalid.samples ?? []) as unknown as readonly unknown[];
      const first = Array.from(samples).findIndex(Boolean);
      if (first >= 0) setOpenSample(first);
    },
  );

  const busy = create.isPending;
  const uploading = uploads > 0;

  // Auto-save everything typed so far; stops once the request is being sent.
  const allValues = useWatch({ control }) as BookingFormValues;
  const autoSave = useAutoSave({
    kind: 'booking_request',
    scopeId: lab.id,
    data: toBookingDraftData(allValues),
    enabled: !create.isPending && !create.isSuccess,
  });
  const discard = useDiscardDraft('booking_request', lab.id);
  const discardDraft = () =>
    discard.mutate(undefined, {
      onSuccess: () => {
        // The draft's uploads go with it.
        const { samples, documents } = getValues();
        const formFiles = samples.flatMap((sample) => Object.values(sample.testForms).flatMap((entry) => entry.files));
        for (const file of [...formFiles, ...documents]) discardUpload(file.id);
        const empty = fresh();
        reset(empty);
        autoSave.rebase(toBookingDraftData(empty));
        setRestored(null);
        setOpenSample(nextToFill(-1));
      },
    });

  const holidaysAhead = lab.holidays.filter((date) => date > today).slice(0, 6);

  return (
    <form onSubmit={submit} noValidate>
      {restored ? (
        <div className="mb-[14px]">
          <RestoredDraftBanner savedAt={restored.savedAt} onDiscard={discardDraft} discarding={discard.isPending}>
            {restored.changedQuestions.length
              ? `${lab.name} has changed ${plural(restored.changedQuestions.length, 'question')} you had answered since (${restored.changedQuestions.join(', ')}); please answer ${restored.changedQuestions.length === 1 ? 'it' : 'them'} again.`
              : null}
            {restored.changedQuestions.length && restored.lostFiles.length ? ' ' : null}
            {restored.lostFiles.length
              ? `${plural(restored.lostFiles.length, 'file')} you had uploaded can no longer be used (${restored.lostFiles.join(', ')}); please upload ${restored.lostFiles.length === 1 ? 'it' : 'them'} again.`
              : null}
          </RestoredDraftBanner>
        </div>
      ) : null}
      <TwoColumn>
        <div>
          <Panel>
            <PanelHeader>
              <h2>Samples</h2>
            </PanelHeader>
            <PanelBody>
              <SampleForms
                control={control}
                setValue={setValue}
                offers={offers}
                rules={lab.sampleFieldRules}
                errors={errors.samples}
                labName={lab.name}
                disabled={busy}
                onUploading={onUploading}
                open={openSample}
                onOpen={setOpenSample}
                onDone={(index) => void doneWithSample(index)}
              />
            </PanelBody>
          </Panel>
          <Panel>
            <PanelHeader>
              <h2>Sending the samples</h2>
            </PanelHeader>
            <PanelBody>
              <FieldGrid>
                <Field label="Hazard class" error={errors.hazardClass?.message}>
                  <Select {...register('hazardClass')}>
                    {HAZARD_CLASSES.map((hazard) => (
                      <option key={hazard} value={hazard}>
                        {HAZARD_LABEL[hazard]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="How will the samples reach the lab?" error={errors.dispatchMode?.message}>
                  <Controller
                    control={control}
                    name="dispatchMode"
                    render={({ field }) => (
                      <SegmentedControl
                        name="dispatchMode"
                        value={field.value}
                        onChange={field.onChange}
                        options={[...DISPATCH_MODES].reverse().map((mode) => ({ value: mode, label: DISPATCH_MODE_CHOICE[mode] }))}
                      />
                    )}
                  />
                </Field>
                <Field
                  label="Expected arrival at lab"
                  hint={[
                    lab.receivingHours ? `Receiving hours: ${lab.receivingHours}.` : '',
                    holidaysAhead.length ? `Closed on ${holidaysAhead.map((date) => formatDate(date)).join(', ')}.` : '',
                  ]
                    .filter(Boolean)
                    .join(' ') || undefined}
                  error={errors.requestedDate?.message}
                >
                  <Input type="date" min={addDays(today, 1)} {...register('requestedDate')} />
                </Field>
                <Field label="Notes for the lab" optional className="col-span-full" error={errors.notes?.message}>
                  <Textarea placeholder="Specification limits, drawing number, anything the lab should know" {...register('notes')} />
                </Field>
              </FieldGrid>
            </PanelBody>
          </Panel>
          <Panel>
            <PanelHeader>
              <h2>Documents</h2>
            </PanelHeader>
            <PanelBody className="grid gap-[14px]">
              <Field label="Other documents" optional hint="Drawings, specifications or a purchase order. PDF or image.">
                <Controller
                  control={control}
                  name="documents"
                  render={({ field }) => (
                    <UploadedFileList
                      kind="booking_doc"
                      value={field.value}
                      onChange={field.onChange}
                      kinds={['pdf', 'image']}
                      maxFiles={10}
                      disabled={busy}
                      onUploading={onUploading}
                    />
                  )}
                />
              </Field>
            </PanelBody>
          </Panel>
        </div>
        <EstimatePanel prices={samplePrices(allValues, lab.tests)}>
          <FormError>{formError}</FormError>
          <Button variant="primary" type="submit" className="mt-[14px] w-full" disabled={busy || uploading}>
            {busy ? 'Sending…' : uploading ? 'Uploading files…' : 'Send booking request'}
          </Button>
          <div className="mt-2">
            <DraftStatus status={autoSave.status} savedAt={autoSave.savedAt} />
          </div>
        </EstimatePanel>
      </TwoColumn>
    </form>
  );
}

/** "Book a test": one lab, its samples (each with its tests and request form), arrival, documents and the estimate. */
export function BookTestView() {
  const { id } = useParams<{ id: string }>();
  const testIds = parseTestIds(useSearchParams().get('tests'));
  const lab = useLabDetail(id);

  if (lab.isPending) return <Loading />;
  if (lab.isError) {
    return (
      <Panel>
        <ErrorState title="Could not load this lab" onRetry={() => lab.refetch()}>
          {errorMessage(lab.error)}
        </ErrorState>
      </Panel>
    );
  }
  const chosen = selectedTests(lab.data.tests, testIds).map((test) => test.id);
  const back = labHref(lab.data.id, chosen);
  return (
    <>
      <ButtonLink href={back} variant="link">
        <Icon name="back" size={16} /> {lab.data.name}
      </ButtonLink>
      {!lab.data.bookable ? (
        <Panel className="mt-3">
          <EmptyState title="This lab can’t be booked right now." action={<ButtonLink href={back}>Back to {lab.data.name}</ButtonLink>}>
            The lab page says why.
          </EmptyState>
        </Panel>
      ) : (
        <>
          <PageHeader
            className="mt-3"
            title="Book a test"
            sub={`${lab.data.name} gets your request and replies within its working hours. You pay only after the lab accepts.`}
          />
          <BookingFormWithDraft lab={lab.data} chosenTestIds={chosen} />
        </>
      )}
    </>
  );
}
