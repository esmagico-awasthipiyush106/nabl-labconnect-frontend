import type { Role, UserStatus } from '@/contract';
import type { ChipTone } from '@/components/ui';

/** How a role shows in the console: a readable label and a chip tone. */
export const ROLE_META: Record<Role, { label: string; tone: ChipTone }> = {
  buyer: { label: 'Buyer', tone: 'neutral' },
  lab: { label: 'Lab', tone: 'neutral' },
  qci_super_admin: { label: 'Super Admin', tone: 'accent' },
  msme_admin: { label: 'MSME Admin', tone: 'info' },
};

export const STATUS_META: Record<UserStatus, { label: string; tone: ChipTone }> = {
  active: { label: 'Active', tone: 'good' },
  invited: { label: 'Invited', tone: 'warn' },
  disabled: { label: 'Disabled', tone: 'bad' },
};
