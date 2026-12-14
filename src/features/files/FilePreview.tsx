'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Loading, Modal } from '@/components/ui';
import { errorMessage } from '@/lib/forms';

// The preview src is a short-lived, single-use signed URL; next/image would cache/optimise it (and
// needs the storage host allow-listed), which is wrong here — a plain <img> is correct.
/* eslint-disable @next/next/no-img-element */

/** A signed link the preview can show (`viewUrl`) or download (`url`). */
export interface PreviewLink {
  url: string;
  viewUrl?: string | null;
  fileName?: string;
}

/** Opens the in-page preview over a signed link fetched on demand (§5.2). */
type Preview = (fetchLink: () => Promise<PreviewLink>) => void;

const FilePreviewContext = createContext<Preview>(() => {
  // No provider mounted (e.g. an isolated test render): previewing is a no-op.
});

/** Opens a stored file in an in-page preview modal. The link is fetched fresh when the modal opens. */
export function useFilePreview(): Preview {
  return useContext(FilePreviewContext);
}

/**
 * Mounts the single in-page file preview modal and makes `useFilePreview()` available to the tree
 * below it (NABL enhancements §5.2). Images and PDFs render inline; a separate Download button, and an
 * "Open in a new tab" link, sit alongside. Place it once, high in the app.
 */
export function FilePreviewProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<{ id: number; fetchLink: () => Promise<PreviewLink> } | null>(null);
  const nextId = useRef(0);
  const preview = useCallback<Preview>((fetchLink) => {
    nextId.current += 1;
    setCurrent({ id: nextId.current, fetchLink });
  }, []);
  return (
    <FilePreviewContext.Provider value={preview}>
      {children}
      {current ? <FilePreviewModal key={current.id} fetchLink={current.fetchLink} onClose={() => setCurrent(null)} /> : null}
    </FilePreviewContext.Provider>
  );
}

type PreviewKind = 'image' | 'embed' | 'none';

/** Images render in `<img>`; everything else the browser can show (PDFs) in an `<iframe>`. */
function previewKind(link: PreviewLink): PreviewKind {
  if (!link.viewUrl) return 'none';
  return /\.(png|jpe?g|webp|gif|bmp)$/i.test(link.fileName ?? '') ? 'image' : 'embed';
}

function FilePreviewModal({ fetchLink, onClose }: { fetchLink: () => Promise<PreviewLink>; onClose: () => void }) {
  const [link, setLink] = useState<PreviewLink | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchLink()
      .then((resolved) => active && setLink(resolved))
      .catch((caught) => active && setError(errorMessage(caught)));
    return () => {
      active = false;
    };
  }, [fetchLink]);

  const name = link?.fileName ?? 'File';
  const kind = link ? previewKind(link) : 'none';

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={name}
      footer={
        <>
          {link?.viewUrl ? (
            <a href={link.viewUrl} target="_blank" rel="noreferrer" className="mr-auto self-center text-[13px] text-muted underline">
              Open in a new tab
            </a>
          ) : null}
          <Button onClick={onClose}>Close</Button>
          {link ? (
            <Button variant="primary" onClick={() => window.location.assign(link.url)}>
              Download
            </Button>
          ) : null}
        </>
      }
    >
      {error ? (
        <p className="text-[14px] text-bad" role="alert">
          {error}
        </p>
      ) : !link ? (
        <Loading />
      ) : kind === 'image' ? (
        <img src={link.viewUrl ?? undefined} alt={name} className="mx-auto block max-h-[72vh] max-w-full rounded-md" />
      ) : kind === 'embed' ? (
        <iframe src={link.viewUrl ?? undefined} title={name} className="h-[72vh] w-full rounded-md border border-line" />
      ) : (
        <p className="text-[14px] text-muted">This file can’t be shown here. Use Download to save it.</p>
      )}
    </Modal>
  );
}
