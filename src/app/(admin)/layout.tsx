import { AdminShell } from '@/components/shell/SessionShell';
import { LiveShell } from '@/features/shell/LiveShell';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AdminShell badgesSource={LiveShell}>{children}</AdminShell>;
}
