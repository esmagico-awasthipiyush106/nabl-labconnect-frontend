'use client';

import type { ReactNode } from 'react';
import type { CommsLogEntry, CommsLogKind } from '@/contract';
import { Timeline } from '@/components/booking';
import { Chip, ErrorState, Loading, Panel, PanelBody, PanelHeader, type ChipTone } from '@/components/ui';
import { errorMessage } from '@/lib/forms';
import { useBookingCommsLog } from './hooks';

const KIND_META: Record<CommsLogKind, { label: string; tone: ChipTone }> = {
  event: { label: 'Action', tone: 'neutral' },
  dispute: { label: 'Dispute', tone: 'bad' },
  notification: { label: 'Notice', tone: 'info' },
};

const PARTY_LABEL: Record<string, string> = {
  buyer: 'Buyer',
  lab: 'Lab',
  admin: 'Admin',
  system: 'System',
};

function partyLine(entry: CommsLogEntry): string {
  const party = PARTY_LABEL[entry.party] ?? entry.party;
  return entry.partyName ? `${party} · ${entry.partyName}` : party;
}

function entryText(entry: CommsLogEntry): ReactNode {
  const kind = KIND_META[entry.kind];
  const label = entry.kind === 'notification' && entry.channel ? `${kind.label} · ${entry.channel}` : kind.label;
  return (
    <span>
      <Chip tone={kind.tone} className="mr-1.5 align-middle text-[11px]">
        {label}
      </Chip>
      {entry.text}
    </span>
  );
}

/**
 * Admin only: a booking's full communication history (section 9.4). Read-only; it merges the
 * timeline events, the dispute's own messages and the notifications each party received, newest first.
 */
export function CommsLogPanel({ bookingId }: { bookingId: string }) {
  const log = useBookingCommsLog(bookingId);
  return (
    <Panel>
      <PanelHeader>
        <h2>Communication log</h2>
      </PanelHeader>
      <PanelBody>
        {log.isPending ? (
          <Loading />
        ) : log.isError ? (
          <ErrorState title="Could not load the communication log" onRetry={() => log.refetch()}>
            {errorMessage(log.error)}
          </ErrorState>
        ) : log.data.entries.length === 0 ? (
          <p className="text-[14px] text-muted">Nothing has been said or done yet.</p>
        ) : (
          <Timeline
            events={[...log.data.entries].reverse().map((entry) => ({
              id: entry.id,
              text: entryText(entry),
              at: entry.at,
              actor: partyLine(entry),
            }))}
          />
        )}
      </PanelBody>
    </Panel>
  );
}
