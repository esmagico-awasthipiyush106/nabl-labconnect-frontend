import { describe, expect, it } from 'vitest';
import { ROLES } from '@/contract';
import { requiredRole } from '@/lib/routes';
import { NAV, VERIFY_ITEM, activeHref } from './nav';

describe('navigation', () => {
  it('only links each role to pages that role may open', () => {
    for (const role of ROLES) {
      for (const item of NAV[role]) {
        const needed = requiredRole(item.href);
        const allowed = needed === 'any' || (Array.isArray(needed) ? needed.includes(role) : needed === role);
        expect(allowed, `${role} → ${item.href}`).toBe(true);
      }
    }
    expect(requiredRole(VERIFY_ITEM.href)).toBeNull();
  });

  it('highlights the longest matching item', () => {
    expect(activeHref('/admin', NAV.qci_super_admin)).toBe('/admin');
    expect(activeHref('/admin/bookings', NAV.qci_super_admin)).toBe('/admin/bookings');
    expect(activeHref('/admin/audit-log', NAV.qci_super_admin)).toBe('/admin/settings');
    expect(activeHref('/admin/disputes', NAV.msme_admin)).toBe('/admin/disputes');
    expect(activeHref('/labs/abc/book', NAV.buyer)).toBe('/search');
    expect(activeHref('/bookings/abc', NAV.buyer)).toBe('/bookings');
    expect(activeHref('/bookings/abc', NAV.lab)).toBeNull();
    expect(activeHref(null, NAV.buyer)).toBeNull();
  });
});
