'use client';

import { useEffect, useState } from 'react';
import { ADMIN_ROLES, ROLES, isAdminRole, type AdminUser, type Role, type UserStatus } from '@/contract';
import {
  Button,
  Chip,
  EmptyState,
  ErrorState,
  Field,
  FilterChip,
  FilterRow,
  Input,
  Loading,
  Modal,
  PageHeader,
  Pager,
  Panel,
  PanelBody,
  Select,
  Table,
  Td,
  Th,
  useToast,
} from '@/components/ui';
import { errorMessage } from '@/lib/forms';
import { formatDate } from '@/lib/format';
import { useSession } from '@/lib/session-context';
import { ADMIN_USERS_PAGE_SIZE, useAdminUsers, useCreateAdminUser, useSetUserRole, useSetUserStatus } from './hooks';
import { ROLE_META, STATUS_META } from './forms';

const STATUS_CHOICES: readonly { value: UserStatus | undefined; label: string }[] = [
  { value: undefined, label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'invited', label: 'Invited' },
  { value: 'disabled', label: 'Disabled' },
];

/** Super Admin: the user console (section 9.3). Search and filter users, invite administrators, enable/disable accounts, move admins between tiers. */
export function AdminUsersView() {
  const session = useSession();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [role, setRole] = useState<Role | ''>('');
  const [status, setStatus] = useState<UserStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [inviting, setInviting] = useState(false);
  const [changingTier, setChangingTier] = useState<AdminUser | null>(null);
  const [togglingStatus, setTogglingStatus] = useState<AdminUser | null>(null);

  const list = useAdminUsers({
    q: q || undefined,
    role: role || undefined,
    status,
    page,
    pageSize: ADMIN_USERS_PAGE_SIZE,
  });

  // Search as the admin types, after a short pause.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <>
      <PageHeader
        title="Users"
        sub="Everyone on Lab Connect: buyers, labs and administrators. Invite a new administrator, enable or disable an account, or move an administrator between the Super Admin and MSME Admin tiers. A buyer's or lab's role stays with its organisation."
        actions={
          <Button variant="primary" onClick={() => setInviting(true)}>
            Invite administrator
          </Button>
        }
      />
      <Panel className="mt-0 mb-[14px]">
        <PanelBody className="flex flex-wrap items-end gap-[10px]">
          <Field label="Search" className="min-w-[220px] flex-[2]">
            <Input
              type="search"
              value={search}
              placeholder="Name or email"
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
          <Field label="Role" className="min-w-[160px]">
            <Select
              value={role}
              onChange={(event) => {
                setRole(event.target.value as Role | '');
                setPage(1);
              }}
            >
              <option value="">All roles</option>
              {ROLES.map((value) => (
                <option key={value} value={value}>
                  {ROLE_META[value].label}
                </option>
              ))}
            </Select>
          </Field>
        </PanelBody>
      </Panel>
      <FilterRow role="group" aria-label="Status">
        {STATUS_CHOICES.map((choice) => (
          <FilterChip
            key={choice.label}
            on={status === choice.value}
            onClick={() => {
              setStatus(choice.value);
              setPage(1);
            }}
          >
            {choice.label}
          </FilterChip>
        ))}
      </FilterRow>
      <Panel aria-busy={list.isFetching}>
        {list.isPending ? (
          <Loading />
        ) : list.isError ? (
          <ErrorState title="Could not load the users" onRetry={() => list.refetch()}>
            {errorMessage(list.error)}
          </ErrorState>
        ) : list.data.items.length === 0 ? (
          <EmptyState title={q || role || status ? 'No user matches' : 'No users yet'}>
            {q || role || status ? 'Try a different search or filter.' : 'Users appear here as they join.'}
          </EmptyState>
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>User</Th>
                  <Th>Role</Th>
                  <Th>Organisation</Th>
                  <Th>Status</Th>
                  <Th>Joined</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((user) => {
                  const isSelf = session?.email === user.email;
                  return (
                    <tr key={user.id}>
                      <Td className="min-w-[200px]">
                        <span className="font-medium">{user.name}</span>
                        {isSelf ? <span className="ml-1.5 text-[12px] text-muted">(you)</span> : null}
                        <div className="text-[13px] text-muted">{user.email}</div>
                      </Td>
                      <Td>
                        <Chip tone={ROLE_META[user.role].tone}>{ROLE_META[user.role].label}</Chip>
                      </Td>
                      <Td className="min-w-[160px]">{user.orgName ?? <span className="text-muted">—</span>}</Td>
                      <Td>
                        <Chip tone={STATUS_META[user.status].tone}>{STATUS_META[user.status].label}</Chip>
                      </Td>
                      <Td className="whitespace-nowrap text-[13px] text-muted">{formatDate(user.createdAt)}</Td>
                      <Td num className="whitespace-nowrap">
                        {isSelf ? null : (
                          <span className="inline-flex gap-1.5">
                            {isAdminRole(user.role) ? (
                              <Button size="sm" onClick={() => setChangingTier(user)}>
                                Change tier
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              variant={user.status === 'disabled' ? 'primary' : 'danger'}
                              onClick={() => setTogglingStatus(user)}
                            >
                              {user.status === 'disabled' ? 'Enable' : 'Disable'}
                            </Button>
                          </span>
                        )}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <Pager page={list.data.page} pageSize={ADMIN_USERS_PAGE_SIZE} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Panel>
      {inviting ? <InviteModal onClose={() => setInviting(false)} /> : null}
      {changingTier ? <ChangeTierModal user={changingTier} onClose={() => setChangingTier(null)} /> : null}
      {togglingStatus ? <StatusModal user={togglingStatus} onClose={() => setTogglingStatus(null)} /> : null}
    </>
  );
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();
  const create = useCreateAdminUser();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<(typeof ADMIN_ROLES)[number]>('msme_admin');

  const submit = () =>
    create.mutate(
      { name: name.trim(), email: email.trim(), phone: phone.trim() || null, role },
      {
        onSuccess: (user) => {
          toast(`Invited ${user.name} as ${ROLE_META[user.role].label}`);
          onClose();
        },
      },
    );

  return (
    <Modal
      open
      onClose={onClose}
      onSubmit={submit}
      title="Invite an administrator"
      footer={
        <>
          <Button onClick={onClose} disabled={create.isPending}>
            Cancel
          </Button>
          <Button variant="primary" disabled={create.isPending || !name.trim() || !email.trim()} onClick={submit}>
            {create.isPending ? 'Inviting…' : 'Send invitation'}
          </Button>
        </>
      }
    >
      <p className="mb-3 text-[14px] text-muted">
        The new administrator has no organisation and signs in with a one-time code sent to their email.
      </p>
      <Field label="Name" className="mb-3">
        <Input value={name} onChange={(event) => setName(event.target.value)} autoFocus />
      </Field>
      <Field label="Email" className="mb-3">
        <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      </Field>
      <Field label="Phone" optional className="mb-3">
        <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91…" />
      </Field>
      <Field label="Tier">
        <Select value={role} onChange={(event) => setRole(event.target.value as (typeof ADMIN_ROLES)[number])}>
          {ADMIN_ROLES.map((value) => (
            <option key={value} value={value}>
              {ROLE_META[value].label}
            </option>
          ))}
        </Select>
      </Field>
      {create.isError ? <p className="mt-3 text-[14px] text-bad">{errorMessage(create.error)}</p> : null}
    </Modal>
  );
}

function ChangeTierModal({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const { toast } = useToast();
  const setRole = useSetUserRole();
  const other = user.role === 'qci_super_admin' ? 'msme_admin' : 'qci_super_admin';

  const submit = () =>
    setRole.mutate(
      { id: user.id, role: other },
      {
        onSuccess: (updated) => {
          toast(`${updated.name} is now ${ROLE_META[updated.role].label}`);
          onClose();
        },
      },
    );

  return (
    <Modal
      open
      onClose={onClose}
      title={`Change ${user.name}'s tier`}
      footer={
        <>
          <Button onClick={onClose} disabled={setRole.isPending}>
            Cancel
          </Button>
          <Button variant="primary" disabled={setRole.isPending} onClick={submit}>
            {setRole.isPending ? 'Saving…' : `Make ${ROLE_META[other].label}`}
          </Button>
        </>
      }
    >
      <p className="text-[14px]">
        {user.name} is currently <b>{ROLE_META[user.role].label}</b>. Moving them to <b>{ROLE_META[other].label}</b>
        {other === 'msme_admin'
          ? ' limits them to overseeing bookings and disputes.'
          : ' gives them full platform control, including user management and finances.'}
      </p>
      {setRole.isError ? <p className="mt-3 text-[14px] text-bad">{errorMessage(setRole.error)}</p> : null}
    </Modal>
  );
}

function StatusModal({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const { toast } = useToast();
  const setStatus = useSetUserStatus();
  const next: UserStatus = user.status === 'disabled' ? 'active' : 'disabled';
  const disabling = next === 'disabled';

  const submit = () =>
    setStatus.mutate(
      { id: user.id, status: next },
      {
        onSuccess: (updated) => {
          toast(`${updated.name} is now ${STATUS_META[updated.status].label.toLowerCase()}`);
          onClose();
        },
      },
    );

  return (
    <Modal
      open
      onClose={onClose}
      title={`${disabling ? 'Disable' : 'Enable'} ${user.name}`}
      footer={
        <>
          <Button onClick={onClose} disabled={setStatus.isPending}>
            Cancel
          </Button>
          <Button variant={disabling ? 'danger' : 'primary'} disabled={setStatus.isPending} onClick={submit}>
            {setStatus.isPending ? 'Saving…' : disabling ? 'Disable account' : 'Enable account'}
          </Button>
        </>
      }
    >
      <p className="text-[14px]">
        {disabling
          ? `${user.name} will not be able to sign in until the account is enabled again.`
          : `${user.name} will be able to sign in again.`}
      </p>
      {setStatus.isError ? <p className="mt-3 text-[14px] text-bad">{errorMessage(setStatus.error)}</p> : null}
    </Modal>
  );
}
