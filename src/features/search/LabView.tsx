'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Fragment, useState } from 'react';
import { CertChip } from '@/components/lab';
import { MAX_LINES_PER_BOOKING, type LabDetail } from '@/contract';
import {
  Banner,
  Button,
  ButtonLink,
  Checkbox,
  Chip,
  EmptyState,
  ErrorState,
  Icon,
  KeyValue,
  Loading,
  PageHeader,
  Panel,
  PanelBody,
  PanelFooter,
  PanelHeader,
  Row,
  Table,
  Td,
  Th,
  TwoColumn,
} from '@/components/ui';
import { isApiError } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { formatDate, formatINR, plural, todayInKolkata } from '@/lib/format';
import { groupByProduct } from './lab';
import { useLabDetail } from './hooks';
import { bookHref, labBanner, parseTestIds, selectedTests, summariseSelection } from './lab';
import { SEARCH_PATH } from './url';

const BACK = (
  <ButtonLink href={SEARCH_PATH} variant="link">
    <Icon name="back" size={16} /> Back to results
  </ButtonLink>
);

function LabPage({ lab, initialIds }: { lab: LabDetail; initialIds: readonly string[] }) {
  const router = useRouter();
  const [chosenIds, setChosenIds] = useState<string[]>(() => selectedTests(lab.tests, initialIds).map((test) => test.id));
  const chosen = selectedTests(lab.tests, chosenIds);
  const summary = summariseSelection(chosen);
  const banner = labBanner(lab, todayInKolkata());
  const full = chosen.length >= MAX_LINES_PER_BOOKING;

  const toggle = (id: string) =>
    setChosenIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));

  return (
    <>
      {BACK}
      <PageHeader className="mt-3" title={lab.name} sub={lab.address}>
        <Row className="mt-[10px]">
          <CertChip lab={lab} />
          {lab.distanceKm === null ? null : (
            <span className="text-[13px] text-muted">{lab.distanceKm.toLocaleString('en-IN')} km away</span>
          )}
        </Row>
      </PageHeader>
      {banner ? (
        <Banner tone={banner.tone} title={banner.title}>
          {banner.text}
        </Banner>
      ) : null}
      <TwoColumn>
        <Panel>
          <PanelHeader>
            <h2 className="flex-1">Tests</h2>
            {lab.bookable && lab.tests.length ? <span className="text-[13px] text-muted">Select the tests you need</span> : null}
          </PanelHeader>
          {lab.tests.length === 0 ? (
            <EmptyState title="No tests listed">This lab has not published its tests yet.</EmptyState>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th />
                  <Th>Test</Th>
                  <Th>Method</Th>
                  <Th num>Price per sample</Th>
                  <Th num>Turnaround</Th>
                </tr>
              </thead>
              <tbody>
                {groupByProduct(lab.tests).map(([product, tests]) => (
                  <Fragment key={product}>
                    <tr>
                      <Td colSpan={5} className="bg-surface-2 text-[13px] font-semibold">
                        {product}
                      </Td>
                    </tr>
                    {tests.map((test) => {
                      const on = chosenIds.includes(test.id);
                      return (
                        <tr key={test.id}>
                          <Td className="w-[1%]">
                            <Checkbox
                              aria-label={`Select ${test.parameter}`}
                              checked={on}
                              disabled={!lab.bookable || (full && !on)}
                              onChange={() => toggle(test.id)}
                            />
                          </Td>
                          <Td className="min-w-[200px]">
                            <b className="font-medium">{test.parameter}</b>
                            {test.isAccredited ? null : (
                              <>
                                {' '}
                                <Chip tone="warn">Non-accredited</Chip>
                              </>
                            )}
                            {test.minQty ? <div className="text-[13px] text-muted">Sample: {test.minQty}</div> : null}
                            {test.sampleConditions ? <div className="text-[13px] text-muted">{test.sampleConditions}</div> : null}
                          </Td>
                          <Td className="min-w-[120px] text-[13px]">
                            {test.method}
                            {test.range ? <div className="text-muted">{test.range}</div> : null}
                          </Td>
                          <Td num className="whitespace-nowrap">
                            {test.pricePaise === null ? <span className="text-muted">Price on request</span> : formatINR(test.pricePaise)}
                          </Td>
                          <Td num className="whitespace-nowrap">
                            {plural(test.tatDays, 'day')}
                          </Td>
                        </tr>
                      );
                    })}
                  </Fragment>
                ))}
              </tbody>
            </Table>
          )}
          {lab.bookable ? (
            <PanelFooter>
              <span aria-live="polite">
                {summary.count ? (
                  <>
                    {plural(summary.count, 'test')} · <b>{formatINR(summary.perSamplePaise)}</b> per sample before tax
                    {summary.unpricedCount ? (
                      <span className="text-[13px] text-muted">
                        {' '}
                        + {summary.unpricedCount} on request (the lab sets the price in its reply)
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span className="text-muted">No tests selected</span>
                )}
              </span>
              <Button variant="primary" disabled={!summary.count} onClick={() => router.push(bookHref(lab.id, chosenIds))}>
                Continue to booking
              </Button>
            </PanelFooter>
          ) : null}
        </Panel>
        <Panel>
          <PanelHeader>
            <h2>About this lab</h2>
          </PanelHeader>
          <PanelBody>
            <KeyValue
              className="my-0"
              items={[
                { label: 'NABL certificate', value: `${lab.nablCertNo}, valid till ${formatDate(lab.validTo)}` },
                { label: 'Disciplines', value: lab.disciplines.length ? lab.disciplines.join(', ') : '—' },
                { label: 'Receiving hours', value: lab.receivingHours || '—' },
                { label: 'Sample delivery', value: 'You send the sample: drop it in person or use your own courier.' },
                {
                  label: 'Request form',
                  value: requestFormSummary(lab.tests),
                },
              ]}
            />
          </PanelBody>
        </Panel>
      </TwoColumn>
    </>
  );
}

/** How the lab takes its request forms, in one line for "About this lab" (feedback B1.1: per test). */
function requestFormSummary(tests: LabDetail['tests']): string {
  const forms = tests.flatMap((test) => (test.requestForm ? [test.requestForm] : []));
  if (forms.length === 0) return 'No separate form needed.';
  const online = forms.some((form) => form.mode !== 'pdf');
  const pdf = forms.some((form) => form.mode !== 'form');
  const how =
    online && pdf
      ? 'You fill in the test’s request form online or upload its PDF filled in'
      : online
        ? 'You fill in the test’s request form online'
        : 'You download the test’s request form, fill it in and upload it';
  return `${how} while booking, for each test that needs one.`;
}

/** The lab page: header, status banner, the tests with selection, and "About this lab". */
export function LabView() {
  const { id } = useParams<{ id: string }>();
  const initialIds = parseTestIds(useSearchParams().get('tests'));
  const lab = useLabDetail(id);

  if (lab.isPending) return <Loading />;
  if (lab.isError) {
    const missing = isApiError(lab.error) && (lab.error.status === 404 || lab.error.code === 'VALIDATION_FAILED');
    return (
      <>
        {BACK}
        <Panel className="mt-3">
          {missing ? (
            <EmptyState title="Lab not found">This lab is not listed on Lab Connect.</EmptyState>
          ) : (
            <ErrorState title="Could not load this lab" onRetry={() => lab.refetch()}>
              {errorMessage(lab.error)}
            </ErrorState>
          )}
        </Panel>
      </>
    );
  }
  return <LabPage key={lab.data.id} lab={lab.data} initialIds={initialIds} />;
}
