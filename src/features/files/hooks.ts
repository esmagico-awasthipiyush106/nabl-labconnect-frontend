'use client';

import { useMutation } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import type { FileKind, UploadedFile } from '@/contract';
import { useToast } from '@/components/ui';
import { callApi } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { useFilePreview } from './FilePreview';

/** Sends one file to `POST /files`. Use the returned `id` in the request that attaches it. */
export function uploadFile(kind: FileKind, file: File): Promise<UploadedFile> {
  return callApi('fileUpload', { body: { kind }, file });
}

export function useUploadFile(kind: FileKind) {
  return useMutation({ mutationFn: (file: File) => uploadFile(kind, file) });
}

/** `view` shows a PDF or image in the in-page preview (§5.2); `download` saves the file. */
export type OpenMode = 'view' | 'download';

/** A signed link: `url` saves the file, `viewUrl` (when there is one) shows it in the browser. */
interface OpenableLink {
  url: string;
  viewUrl?: string | null;
  fileName?: string;
}

/**
 * Opens a short-lived signed link. `view` shows the file in the in-page preview modal (§5.2);
 * `download` saves it without leaving the page. `key` names what is downloading, for a busy state
 * on the download button: `isOpening(key)` or `isOpening(key, mode)`.
 */
export function useOpenLink() {
  const { toast } = useToast();
  const preview = useFilePreview();
  const [opening, setOpening] = useState<{ key: string; mode: OpenMode } | null>(null);
  const open = useCallback(
    async (key: string, fetchLink: () => Promise<OpenableLink>, mode: OpenMode = 'view') => {
      if (mode === 'view') {
        // Show it in the in-page preview; the modal fetches the signed link and renders it (§5.2).
        preview(fetchLink);
        return;
      }
      setOpening({ key, mode });
      try {
        window.location.assign((await fetchLink()).url);
      } catch (error) {
        toast(errorMessage(error), { tone: 'bad' });
      } finally {
        setOpening(null);
      }
    },
    [preview, toast],
  );
  const isOpening = useCallback(
    (key: string, mode?: OpenMode) => opening !== null && opening.key === key && (mode === undefined || opening.mode === mode),
    [opening],
  );
  return { open, isOpening };
}

/** Views or downloads a stored file through a short-lived signed link from `GET /files/:id`. */
export function useOpenFile() {
  const { open: openLink, isOpening } = useOpenLink();
  const open = useCallback(
    (fileId: string, mode: OpenMode = 'view') =>
      openLink(fileId, async () => (await callApi('fileGet', { params: { id: fileId } })).download, mode),
    [openLink],
  );
  return { open, isOpening };
}
