'use client';

import type { ReactNode } from 'react';
import { isAdminRole, type Role } from '@/contract';
import { NavBadgesProvider } from '@/components/shell';
import { useAdminNavCounts } from '@/features/admin/hooks';
import { useNavBadgeCounts } from '@/features/booking/hooks';
import { LiveNotifications } from '@/features/notifications/LiveNotifications';

/**
 * Live data for the shell below it: the counts next to the navigation items (from the booking
 * lists, plus pending refunds for the admin) and the notifications behind the bell.
 */
export function LiveShell({ role, children }: { role: Role; children: ReactNode }) {
  const bookingCounts = useNavBadgeCounts(role);
  const adminCounts = useAdminNavCounts(isAdminRole(role));
  return (
    <NavBadgesProvider badges={{ ...bookingCounts, ...adminCounts }}>
      <LiveNotifications>{children}</LiveNotifications>
    </NavBadgesProvider>
  );
}
