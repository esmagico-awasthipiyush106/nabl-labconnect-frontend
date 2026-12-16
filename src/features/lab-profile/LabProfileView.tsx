'use client';

import { ErrorState, Loading, Panel } from '@/components/ui';
import { errorMessage } from '@/lib/forms';
import { BankAccountPanel } from './BankAccountPanel';
import { BookabilityBanner, DetailsPanel } from './DetailsPanel';
import { HolidaysPanel } from './HolidaysPanel';
import { useLabProfile } from './hooks';
import { SampleFieldsPanel } from './SampleFieldsPanel';
import { TestsPanel } from './TestsPanel';

/** Everything a lab manages about itself. Each panel loads and saves on its own. */
export function LabProfileView() {
  const profile = useLabProfile();
  return (
    <>
      {profile.isPending ? (
        <Panel>
          <Loading />
        </Panel>
      ) : profile.isError ? (
        <Panel>
          <ErrorState title="Could not load your lab profile" onRetry={() => profile.refetch()}>
            {errorMessage(profile.error)}
          </ErrorState>
        </Panel>
      ) : (
        <>
          <BookabilityBanner profile={profile.data} />
          <DetailsPanel profile={profile.data} />
        </>
      )}
      <TestsPanel />
      {profile.data ? <SampleFieldsPanel profile={profile.data} /> : null}
      <HolidaysPanel />
      <BankAccountPanel />
    </>
  );
}
