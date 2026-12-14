'use client';

import { Button, Icon } from '@/components/ui';
import type { OpenMode } from './hooks';

/**
 * View (in the in-page preview, §5.2) and Download buttons for one stored file. `name` goes into the
 * buttons' accessible names ("View report.pdf"); `busy(mode)` says which one is downloading.
 */
export function OpenButtons({
  name,
  onOpen,
  busy,
  viewLabel = 'View',
  downloadLabel = 'Download',
}: {
  name: string;
  onOpen: (mode: OpenMode) => void;
  busy: (mode: OpenMode) => boolean;
  viewLabel?: string;
  downloadLabel?: string;
}) {
  const anyBusy = busy('view') || busy('download');
  return (
    <>
      <Button size="sm" disabled={anyBusy} onClick={() => onOpen('view')} aria-label={`${viewLabel} ${name}`}>
        <Icon name="doc" size={16} /> {busy('view') ? 'Opening…' : viewLabel}
      </Button>
      <Button size="sm" disabled={anyBusy} onClick={() => onOpen('download')} aria-label={`${downloadLabel} ${name}`}>
        <Icon name="download" size={16} /> {busy('download') ? 'Downloading…' : downloadLabel}
      </Button>
    </>
  );
}
