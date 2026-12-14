import type { Metadata } from 'next';
import { AdminUsersView } from '@/features/admin-users/AdminUsersView';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Users' };

export default async function Page() {
  // The user console is the QCI Super Admin's; an MSME Admin is sent back to the overview.
  await requireSession('qci_super_admin');
  return <AdminUsersView />;
}
