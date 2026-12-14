import type { Role } from '@/contract';
import type { IconName } from '@/components/ui';
import { isUnder } from '@/lib/routes';

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Shorter label for the phone tab bar. */
  tabLabel?: string;
  /** Other path prefixes that keep this item highlighted (a lab page belongs to "Find a lab"). */
  alsoUnder?: readonly string[];
}

/** Main navigation per role (PLAN B-3). */
export const NAV: Record<Role, readonly NavItem[]> = {
  buyer: [
    { href: '/search', label: 'Find a lab', icon: 'search', alsoUnder: ['/labs'] },
    { href: '/bookings', label: 'My bookings', icon: 'list' },
    { href: '/reports', label: 'Reports', icon: 'doc' },
  ],
  lab: [
    { href: '/lab/requests', label: 'Requests', icon: 'inbox' },
    { href: '/lab/bookings', label: 'Bookings', icon: 'list' },
    { href: '/lab/intake', label: 'Sample intake', icon: 'box', tabLabel: 'Intake' },
    { href: '/lab/testing', label: 'Testing', icon: 'flask' },
    { href: '/lab/profile', label: 'Lab profile', icon: 'lab' },
    { href: '/lab/payouts', label: 'Payouts', icon: 'money' },
  ],
  // QCI Super Admin: full platform control, including the user console (section 9).
  qci_super_admin: [
    { href: '/admin', label: 'Overview', icon: 'grid' },
    { href: '/admin/bookings', label: 'Bookings', icon: 'list' },
    { href: '/admin/labs', label: 'Labs', icon: 'lab' },
    { href: '/admin/applications', label: 'Applications', icon: 'doc' },
    { href: '/admin/disputes', label: 'Disputes', icon: 'flag' },
    { href: '/admin/refunds', label: 'Refunds', icon: 'undo' },
    { href: '/admin/ledger', label: 'Ledger', icon: 'bank' },
    { href: '/admin/users', label: 'Users', icon: 'sign' },
    { href: '/admin/settings', label: 'Settings', icon: 'sliders', alsoUnder: ['/admin/audit-log'] },
  ],
  // MSME Admin: oversight of bookings & disputes only (section 9).
  msme_admin: [
    { href: '/admin', label: 'Overview', icon: 'grid' },
    { href: '/admin/bookings', label: 'Bookings', icon: 'list' },
    { href: '/admin/disputes', label: 'Disputes', icon: 'flag' },
  ],
};

/** Shown to every role under the separator. */
export const VERIFY_ITEM: NavItem = { href: '/verify', label: 'Verify a report', icon: 'shield', tabLabel: 'Verify' };

export const ROLE_LABEL: Record<Role, string> = {
  buyer: 'Buyer',
  lab: 'Lab',
  qci_super_admin: 'Super Admin',
  msme_admin: 'MSME Admin',
};

/** Counts shown next to navigation items, keyed by the item's href. */
export type NavBadges = Readonly<Record<string, number | undefined>>;

/** The href of the item the current path belongs to: the longest matching prefix wins. */
export function activeHref(pathname: string | null, items: readonly NavItem[]): string | null {
  if (!pathname) return null;
  let best: { href: string; length: number } | null = null;
  for (const item of items) {
    for (const base of [item.href, ...(item.alsoUnder ?? [])]) {
      if (isUnder(pathname, base) && (!best || base.length > best.length)) best = { href: item.href, length: base.length };
    }
  }
  return best?.href ?? null;
}
