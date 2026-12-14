'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateAdminUserBody, RouteQueryInput, SetUserRoleBody, SetUserStatusBody } from '@/contract';
import { callApi } from '@/lib/api';

const keys = {
  lists: ['admin', 'users', 'list'] as const,
  list: (query: RouteQueryInput<'adminUsersList'>) => ['admin', 'users', 'list', query] as const,
};

export const ADMIN_USERS_PAGE_SIZE = 20;

/** The Super Admin's list of users. `q` matches name and email; `role` and `status` filter. */
export function useAdminUsers(query: RouteQueryInput<'adminUsersList'>) {
  return useQuery({
    queryKey: keys.list(query),
    queryFn: () => callApi('adminUsersList', { query }),
    placeholderData: keepPreviousData,
  });
}

/** Invite a new administrator (Super Admin or MSME Admin). They sign in with a one-time code. */
export function useCreateAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateAdminUserBody) => callApi('adminUserCreate', { body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.lists }),
  });
}

/** Enable or disable any account. */
export function useSetUserStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string } & SetUserStatusBody) =>
      callApi('adminUserSetStatus', { params: { id }, body: { status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.lists }),
  });
}

/** Move an administrator between the Super Admin and MSME Admin tiers. */
export function useSetUserRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: string } & SetUserRoleBody) =>
      callApi('adminUserSetRole', { params: { id }, body: { role } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.lists }),
  });
}
