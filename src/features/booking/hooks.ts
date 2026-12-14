'use client';

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AcceptBookingBody,
  BookingDetail,
  CancelBookingBody,
  ConsentDeviationBody,
  CreateBookingBody,
  ReleaseReportsBody,
  RejectBookingBody,
  Role,
  RouteQueryInput,
} from '@/contract';
import { isAdminRole } from '@/contract';
import type { NavBadges } from '@/components/shell';
import { callApi } from '@/lib/api';
import { toCreateBookingBody } from './forms';

type ListQuery = RouteQueryInput<'bookingsList'>;

export const bookingKeys = {
  all: ['bookings'] as const,
  lists: ['bookings', 'list'] as const,
  list: (query: ListQuery) => ['bookings', 'list', query] as const,
  detail: (id: string) => ['bookings', 'detail', id] as const,
};

export const BOOKINGS_PAGE_SIZE = 20;

/** The caller's bookings: a buyer's organisation, a lab's site, or everything for the admin. */
export function useBookings(query: ListQuery, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: bookingKeys.list(query),
    queryFn: () => callApi('bookingsList', { query }),
    placeholderData: keepPreviousData,
    enabled: options.enabled,
  });
}

/**
 * One booking. Refreshed every minute while open, because the other side and the timers change it;
 * `pollMs` asks for other refreshes, possibly depending on the booking (faster while a payment is
 * being confirmed).
 */
export function useBooking(
  id: string,
  options: { pollMs?: number | false | ((booking: BookingDetail | undefined) => number | false); enabled?: boolean } = {},
) {
  const { pollMs } = options;
  return useQuery({
    queryKey: bookingKeys.detail(id),
    queryFn: () => callApi('bookingDetail', { params: { id } }),
    refetchInterval: (query) => (typeof pollMs === 'function' ? pollMs(query.state.data) : (pollMs ?? 60_000)),
    refetchOnWindowFocus: true,
    enabled: options.enabled,
  });
}

/** Booking actions without a form of their own. Each answers with the updated booking. */
export type BookingActionInput =
  | { type: 'withdraw'; id: string }
  | { type: 'cancel'; id: string; body: CancelBookingBody }
  | { type: 'accept'; id: string; body: AcceptBookingBody }
  | { type: 'reject'; id: string; body: RejectBookingBody }
  | { type: 'accept_counter'; id: string }
  | { type: 'decline_counter'; id: string }
  | { type: 'consent_deviation'; id: string; body: ConsentDeviationBody }
  | { type: 'decline_deviation'; id: string }
  | { type: 'release'; id: string; body: ReleaseReportsBody };

function sendAction(input: BookingActionInput): Promise<BookingDetail> {
  const params = { id: input.id };
  switch (input.type) {
    case 'withdraw':
      return callApi('bookingWithdraw', { params, body: {} });
    case 'cancel':
      return callApi('bookingCancel', { params, body: input.body });
    case 'accept':
      return callApi('bookingAccept', { params, body: input.body });
    case 'reject':
      return callApi('bookingReject', { params, body: input.body });
    case 'accept_counter':
      return callApi('bookingCounterAccept', { params, body: {} });
    case 'decline_counter':
      return callApi('bookingCounterDecline', { params, body: {} });
    case 'consent_deviation':
      return callApi('bookingDeviationConsent', { params, body: input.body });
    case 'decline_deviation':
      return callApi('bookingDeviationDecline', { params, body: {} });
    case 'release':
      return callApi('bookingRelease', { params, body: input.body });
  }
}

/**
 * Runs one booking action. The answer replaces the cached booking and every list (and the
 * navigation badges, which are list queries) is fetched again. After a refusal the booking is
 * fetched again too: a refusal usually means it changed under the page.
 */
export function useBookingAction() {
  return useBookingUpdate(sendAction);
}

/**
 * A mutation whose answer is the updated booking (every `POST /bookings/:id/...` answers so):
 * the answer replaces the cached booking and the lists are fetched again; after a refusal the
 * booking is fetched again.
 */
export function useBookingUpdate<I extends { id: string }>(send: (input: I) => Promise<BookingDetail>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (booking) => {
      queryClient.setQueryData(bookingKeys.detail(booking.id), booking);
      return queryClient.invalidateQueries({ queryKey: bookingKeys.lists });
    },
    onError: (_error, input) => queryClient.invalidateQueries({ queryKey: bookingKeys.detail(input.id) }),
  });
}

/** Fetches the booking and the lists again, after a change whose answer is not the booking. */
export function useRefreshBooking() {
  const queryClient = useQueryClient();
  return (id: string) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: bookingKeys.detail(id) }),
      queryClient.invalidateQueries({ queryKey: bookingKeys.lists }),
    ]);
}

/** Submits the booking. The filled request forms and extra documents were uploaded as they were picked: the body refers to them by id. */
export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: CreateBookingBody) => callApi('bookingCreate', { body: toCreateBookingBody(draft) }),
    onSuccess: (created) => {
      queryClient.setQueryData(bookingKeys.detail(created.id), created);
      return queryClient.invalidateQueries({ queryKey: bookingKeys.lists });
    },
  });
}

const COUNT_ONLY = { pageSize: 1 } as const;

/**
 * Counts next to the navigation items, from the booking list endpoint: `viewCounts` for the
 * buyer, and the `total` of a one-row status query for each of the lab's and the admin's queues.
 */
export function useNavBadgeCounts(role: Role): NavBadges {
  const buyer = useBookings(COUNT_ONLY, { enabled: role === 'buyer' });
  const requests = useBookings({ ...COUNT_ONLY, status: 'REQUESTED' }, { enabled: role === 'lab' });
  const intake = useBookings({ ...COUNT_ONLY, status: 'PAID,SHIPPED,AWAITING_DROP' }, { enabled: role === 'lab' });
  const testing = useBookings({ ...COUNT_ONLY, status: 'IN_TESTING' }, { enabled: role === 'lab' });
  const disputes = useBookings({ ...COUNT_ONLY, status: 'DISPUTED' }, { enabled: isAdminRole(role) });
  if (role === 'buyer') return { '/bookings': buyer.data?.viewCounts.needs_action };
  if (role === 'lab') {
    return {
      '/lab/requests': requests.data?.total,
      '/lab/intake': intake.data?.total,
      '/lab/testing': testing.data?.total,
    };
  }
  return { '/admin/disputes': disputes.data?.total };
}

/**
 * Which of these uploaded files can still be used: they exist and are not part of anything yet.
 * Checked before a draft that refers to them is restored. `pending` while any check runs.
 */
export function useUsableFiles(ids: readonly string[], enabled: boolean): { pending: boolean; usable: ReadonlySet<string> } {
  const checks = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['files', id, 'usable'] as const,
      queryFn: () => callApi('fileGet', { params: { id } }),
      enabled,
      retry: false,
      staleTime: 0,
      gcTime: 0,
    })),
  });
  if (!enabled) return { pending: false, usable: new Set() };
  return {
    pending: checks.some((check) => check.isPending),
    usable: new Set(ids.filter((_, i) => checks[i]?.data?.attached === false)),
  };
}
