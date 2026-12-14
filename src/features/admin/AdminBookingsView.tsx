'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, EmptyState, ErrorState, Field, Input, Loading, PageHeader, Pager, Panel, PanelBody, Select } from '@/components/ui';
import { BookingRows } from '@/features/booking/BookingRows';
import { errorMessage } from '@/lib/forms';
import { useSession } from '@/lib/session-context';
import { ADMIN_PAGE_SIZE, useAdminBookings } from './hooks';
import { STATUS_FILTERS, bookingsHref, readStatusFilter } from './overview';

/** Admin: All bookings. Search by booking ID, sample, buyer or lab; filter by status. Filters live in the address. */
export function AdminBookingsView() {
  const router = useRouter();
  const params = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const status = readStatusFilter(params.get('status'));
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const [text, setText] = useState(q);
  const list = useAdminBookings({ q: q || undefined, status: status || undefined, page, pageSize: ADMIN_PAGE_SIZE });
  // Either administrator tier; the booking rows are worded the same for both.
  const role = useSession()?.role ?? 'qci_super_admin';

  const go = (next: { q?: string; status?: string; page?: number }) =>
    router.replace(bookingsHref({ q, status, page: 1, ...next }), { scroll: false });

  const apply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    go({ q: text });
  };

  return (
    <>
      <PageHeader title="All bookings" sub="Every booking on Lab Connect, last changed first." />
      <Panel className="mt-0 mb-[14px]">
        <PanelBody>
          <form role="search" onSubmit={apply} className="flex flex-wrap items-end gap-[10px]">
            <Field label="Search" className="min-w-[200px] flex-[2]">
              <Input
                type="search"
                value={text}
                placeholder="Booking ID, sample, buyer or lab"
                onChange={(event) => setText(event.target.value)}
              />
            </Field>
            <Field label="Status" className="min-w-[160px] flex-1">
              <Select value={status} onChange={(event) => go({ q: text, status: event.target.value })}>
                {STATUS_FILTERS.map((filter) => (
                  <option key={filter.value || 'all'} value={filter.value}>
                    {filter.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Button type="submit" variant="primary">
              Apply
            </Button>
          </form>
        </PanelBody>
      </Panel>
      <Panel aria-busy={list.isFetching}>
        {list.isPending ? (
          <Loading />
        ) : list.isError ? (
          <ErrorState title="Could not load the bookings" onRetry={() => list.refetch()}>
            {errorMessage(list.error)}
          </ErrorState>
        ) : list.data.items.length === 0 ? (
          <EmptyState title="No bookings match.">
            {q || status ? 'Try a shorter search or another status.' : 'Bookings appear here once buyers make requests.'}
          </EmptyState>
        ) : (
          <>
            <BookingRows items={list.data.items} role={role} />
            <Pager page={list.data.page} pageSize={ADMIN_PAGE_SIZE} total={list.data.total} onPage={(next) => go({ page: next })} />
          </>
        )}
      </Panel>
    </>
  );
}
