'use client';

import Link from 'next/link';
import { Fragment } from 'react';
import type { AdminOverview } from '@/contract';
import { Timeline } from '@/components/booking';
import {
  Banner,
  Chip,
  EmptyState,
  ErrorState,
  Loading,
  PageHeader,
  Panel,
  PanelBody,
  PanelHeader,
  Stat,
  StatGrid,
  Table,
  Td,
  TwoColumn,
} from '@/components/ui';
import { BookingRows } from '@/features/booking/BookingRows';
import { errorMessage } from '@/lib/forms';
import { timeLeft } from '@/lib/format';
import { useSession } from '@/lib/session-context';
import { useNow } from '@/lib/use-now';
import { useAdminOverview } from './hooks';
import { exceptionReasons, followUps, overviewTiles, replyTimerTone } from './overview';

function Overview({ data }: { data: AdminOverview }) {
  const now = useNow();
  // Either administrator tier; the exception rows are worded the same for both.
  const role = useSession()?.role ?? 'qci_super_admin';
  const waiting = followUps(data.counts);
  return (
    <>
      {waiting.length ? (
        <Banner tone="warn" flush className="mb-[18px]">
          Waiting for you:{' '}
          {waiting.map((item, index) => (
            <Fragment key={item.href}>
              {index ? ' · ' : ''}
              <Link href={item.href} className="font-medium">
                {item.count} {item.label}
              </Link>
            </Fragment>
          ))}
        </Banner>
      ) : null}
      <StatGrid>
        {overviewTiles(data.counts).map((tile) =>
          tile.href ? (
            <Link key={tile.label} href={tile.href} className="rounded-xl text-ink no-underline hover:[&>div]:bg-surface-2">
              <Stat value={tile.value} label={tile.label} tone={tile.tone} />
            </Link>
          ) : (
            <Stat key={tile.label} value={tile.value} label={tile.label} tone={tile.tone} />
          ),
        )}
      </StatGrid>
      <TwoColumn>
        <div>
          <Panel>
            <PanelHeader>
              <h2>Exceptions</h2>
            </PanelHeader>
            {data.exceptions.length ? (
              <BookingRows
                items={data.exceptions}
                role={role}
                lineOf={(item) => <span className="text-bad">{exceptionReasons(item).join(' · ') || 'Needs a look'}</span>}
              />
            ) : (
              <EmptyState title="No exceptions.">Late samples, accreditation changes and disputes appear here.</EmptyState>
            )}
          </Panel>
          <Panel>
            <PanelHeader>
              <h2>Lab reply timers</h2>
            </PanelHeader>
            {data.replyTimers.length ? (
              <Table>
                <tbody>
                  {data.replyTimers.map((timer) => (
                    <tr key={timer.bookingId}>
                      <Td>
                        <Link href={`/bookings/${timer.bookingId}`} className="font-medium">
                          {timer.bookingCode}
                        </Link>
                      </Td>
                      <Td>{timer.labName}</Td>
                      <Td num>
                        <Chip tone={replyTimerTone(timer.labRespondBy, now)}>{timeLeft(timer.labRespondBy, now)}</Chip>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <EmptyState title="No open requests." />
            )}
          </Panel>
        </div>
        <Panel>
          <PanelHeader>
            <h2>Recent activity</h2>
          </PanelHeader>
          <PanelBody>
            {data.recentActivity.length ? (
              <Timeline
                events={data.recentActivity.map((event, index) => ({
                  id: `${event.bookingId}-${index}`,
                  text: (
                    <>
                      <Link href={`/bookings/${event.bookingId}`} className="font-medium">
                        {event.bookingCode}
                      </Link>{' '}
                      · {event.text}
                    </>
                  ),
                  at: event.createdAt,
                  actor: event.actorName,
                }))}
              />
            ) : (
              <p className="text-[14px] text-muted">Nothing has happened yet.</p>
            )}
          </PanelBody>
        </Panel>
      </TwoColumn>
    </>
  );
}

/** Admin: Operations overview. Counts by stage, exceptions, lab reply timers and recent activity. */
export function OverviewView() {
  const overview = useAdminOverview();
  return (
    <>
      <PageHeader title="Operations overview" sub="Live state of every booking on the platform." />
      {overview.isPending ? (
        <Panel>
          <Loading />
        </Panel>
      ) : overview.isError ? (
        <Panel>
          <ErrorState title="Could not load the overview" onRetry={() => overview.refetch()}>
            {errorMessage(overview.error)}
          </ErrorState>
        </Panel>
      ) : (
        <Overview data={overview.data} />
      )}
    </>
  );
}
