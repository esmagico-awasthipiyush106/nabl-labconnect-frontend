import { describe, expect, it } from 'vitest';
import { isUnder, requiredRole } from './routes';

describe('requiredRole', () => {
  it('maps each area to its role', () => {
    expect(requiredRole('/search')).toBe('buyer');
    expect(requiredRole('/labs/abc/book')).toBe('buyer');
    expect(requiredRole('/bookings')).toBe('buyer');
    expect(requiredRole('/reports')).toBe('buyer');
    expect(requiredRole('/lab/requests')).toBe('lab');
    // Admin area (section 9): overview, bookings and disputes are shared by both tiers; the rest is Super Admin only.
    expect(requiredRole('/admin')).toEqual(['qci_super_admin', 'msme_admin']);
    expect(requiredRole('/admin/bookings')).toEqual(['qci_super_admin', 'msme_admin']);
    expect(requiredRole('/admin/disputes')).toEqual(['qci_super_admin', 'msme_admin']);
    expect(requiredRole('/admin/users')).toEqual(['qci_super_admin']);
    expect(requiredRole('/admin/ledger')).toEqual(['qci_super_admin']);
    expect(requiredRole('/admin/audit-log')).toEqual(['qci_super_admin']);
  });

  it('lets any signed-in role open a booking', () => {
    expect(requiredRole('/bookings/123')).toBe('any');
  });

  it('leaves public pages open', () => {
    for (const path of ['/login', '/signup', '/join', '/verify', '/shared/tok', '/dev/components']) {
      expect(requiredRole(path)).toBeNull();
    }
  });

  it('does not confuse /lab with /labs', () => {
    expect(isUnder('/labs/1', '/lab')).toBe(false);
    expect(requiredRole('/labs/1')).toBe('buyer');
  });
});
