import { ADMIN_ROLES, ROLES, type Role } from '@/contract';

/** Name of the role hint cookie the API sets beside the session cookie. A routing hint only, never trusted. */
export const ROLE_COOKIE = 'lc_role';

export function parseRole(value: string | undefined | null): Role | null {
  return (ROLES as readonly string[]).includes(value ?? '') ? (value as Role) : null;
}

/** Where each role lands after signing in. Both administrator tiers land on the admin overview. */
export const ROLE_HOME: Record<Role, string> = {
  buyer: '/search',
  lab: '/lab/requests',
  qci_super_admin: '/admin',
  msme_admin: '/admin',
};

export const LOGIN_PATH = '/login';

/** True when `pathname` is `base` or lies below it (segment-aware: /lab does not match /labs). */
export function isUnder(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(base + '/');
}

/** Admin paths only the QCI Super Admin may open (section 9); the rest of /admin is shared with the MSME Admin. */
const SUPER_ADMIN_PATHS = [
  '/admin/labs',
  '/admin/applications',
  '/admin/refunds',
  '/admin/ledger',
  '/admin/settings',
  '/admin/audit-log',
  '/admin/users',
] as const;

/**
 * Who may open a path:
 * - a role (or list of roles): only those roles — the admin area is open to both administrator
 *   tiers, except the finance/labs/settings/users pages, which are the Super Admin's alone
 * - 'any': any signed-in user (the shared booking detail)
 * - null: public
 */
export function requiredRole(pathname: string): Role | readonly Role[] | 'any' | null {
  if (isUnder(pathname, '/admin')) {
    return SUPER_ADMIN_PATHS.some((base) => isUnder(pathname, base)) ? (['qci_super_admin'] as const) : ADMIN_ROLES;
  }
  if (isUnder(pathname, '/lab')) return 'lab';
  if (pathname.startsWith('/bookings/')) return 'any';
  if (['/search', '/labs', '/bookings', '/reports'].some((base) => isUnder(pathname, base))) return 'buyer';
  return null;
}
