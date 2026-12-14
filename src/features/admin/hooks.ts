'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AdminCancelBookingBody, ClearFlagsBody, RouteQueryInput, Settings } from '@/contract';
import type { NavBadges } from '@/components/shell';
import { bookingKeys, useBookingUpdate } from '@/features/booking/hooks';
import { ratesKey } from '@/features/booking/rates';
import { uploadFile } from '@/features/files/hooks';
import { callApi } from '@/lib/api';

export const adminKeys = {
  all: ['admin'] as const,
  overview: ['admin', 'overview'] as const,
  refunds: (query: RouteQueryInput<'adminRefundsList'>) => ['admin', 'refunds', query] as const,
  ledger: (query: RouteQueryInput<'adminLedger'>) => ['admin', 'ledger', query] as const,
  settings: ['admin', 'settings'] as const,
  auditLog: (query: RouteQueryInput<'adminAuditLog'>) => ['admin', 'audit-log', query] as const,
  commsLog: (bookingId: string) => ['admin', 'comms-log', bookingId] as const,
};

/**
 * The admin's bookings list lives under the bookings list key, so every booking action (which
 * fetches the booking lists again) refreshes it too.
 */
const adminBookingsKey = (query: RouteQueryInput<'adminBookingsList'>) => [...bookingKeys.lists, 'admin', query] as const;

export const ADMIN_PAGE_SIZE = 20;

/** A booking's full communication log (section 9.4): timeline events, dispute messages and notifications, merged and timestamped. */
export function useBookingCommsLog(bookingId: string) {
  return useQuery({
    queryKey: adminKeys.commsLog(bookingId),
    queryFn: () => callApi('adminBookingCommsLog', { params: { id: bookingId } }),
  });
}

/** The operations dashboard. Refreshed every minute: the reply timers move. */
export function useAdminOverview() {
  return useQuery({
    queryKey: adminKeys.overview,
    queryFn: () => callApi('adminOverview'),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

/** Every booking on the platform, with search and a status filter. */
export function useAdminBookings(query: RouteQueryInput<'adminBookingsList'>) {
  return useQuery({
    queryKey: adminBookingsKey(query),
    queryFn: () => callApi('adminBookingsList', { query }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminRefunds(query: RouteQueryInput<'adminRefundsList'>) {
  return useQuery({
    queryKey: adminKeys.refunds(query),
    queryFn: () => callApi('adminRefundsList', { query }),
    placeholderData: keepPreviousData,
  });
}

/** Sends a pending refund through the gateway. The refund lists, the ledger and the booking are fetched again. */
export function useProcessRefund() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; bookingId: string }) => callApi('adminRefundProcess', { params: { id: input.id }, body: {} }),
    onSettled: (_refund, _error, input) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.all }),
        queryClient.invalidateQueries({ queryKey: bookingKeys.detail(input.bookingId) }),
        queryClient.invalidateQueries({ queryKey: bookingKeys.lists }),
      ]),
  });
}

export function useAdminLedger(query: RouteQueryInput<'adminLedger'>) {
  return useQuery({
    queryKey: adminKeys.ledger(query),
    queryFn: () => callApi('adminLedger', { query }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminSettings() {
  return useQuery({ queryKey: adminKeys.settings, queryFn: () => callApi('adminSettingsGet') });
}

/**
 * Replaces every setting; a new application template is uploaded first and its id sent with them.
 * The public fee rates (the booking form's estimate) and the template link are fetched again too.
 */
export function useSaveSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ body, template }: { body: Settings; template: File | null }) => {
      const uploaded = template ? await uploadFile('lab_application_template', template) : null;
      return callApi('adminSettingsSet', { body: uploaded ? { ...body, labApplicationTemplateFileId: uploaded.id } : body });
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(adminKeys.settings, saved);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ratesKey }),
        queryClient.invalidateQueries({ queryKey: ['lab-applications', 'template'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-log'] }),
      ]);
    },
  });
}

export function useAuditLog(query: RouteQueryInput<'adminAuditLog'>) {
  return useQuery({
    queryKey: adminKeys.auditLog(query),
    queryFn: () => callApi('adminAuditLog', { query }),
    placeholderData: keepPreviousData,
  });
}

/** The admin's actions on one booking that answer with the booking: cancel with a full refund, clear flags. */
export type AdminBookingInput =
  | { type: 'cancel'; id: string; body: AdminCancelBookingBody }
  | { type: 'clear_flags'; id: string; body: ClearFlagsBody };

/** Every booking action fetches the booking lists again, and the overview fetches itself again when opened. */
export function useAdminBookingAction() {
  return useBookingUpdate((input: AdminBookingInput) =>
    input.type === 'cancel'
      ? callApi('adminBookingCancel', { params: { id: input.id }, body: input.body })
      : callApi('adminBookingClearFlags', { params: { id: input.id }, body: input.body }),
  );
}

const ONE = { pageSize: 1 } as const;

/** The admin's extra navigation count: refunds waiting to be processed. */
export function useAdminNavCounts(enabled: boolean): NavBadges {
  const refunds = useQuery({
    queryKey: adminKeys.refunds({ ...ONE, status: 'pending' }),
    queryFn: () => callApi('adminRefundsList', { query: { ...ONE, status: 'pending' } }),
    enabled,
    refetchInterval: 60_000,
  });
  if (!enabled) return {};
  return { '/admin/refunds': refunds.data?.total };
}
