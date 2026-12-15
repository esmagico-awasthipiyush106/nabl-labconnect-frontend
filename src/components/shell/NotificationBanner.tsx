'use client';

import Link from 'next/link';
import { Icon, IconButton } from '@/components/ui';
import { useNotificationsFeed } from './NotificationsButton';

/** How many unread notifications the top-of-page strip shows before pointing to the bell. */
const BANNER_MAX = 3;

/**
 * Section 8 — a role-based notification strip under the top bar. It reuses the bell's feed (so there
 * is no extra fetch), shows the most recent unread notifications with a link to their booking, and
 * dismissing one — or all — marks it read. Nothing is rendered when there is no unread notification,
 * or outside the notifications provider (the public shell and the component showcase).
 */
export function NotificationBanner() {
  const feed = useNotificationsFeed();
  if (!feed) return null;
  const unread = feed.items.filter((note) => !note.read);
  if (unread.length === 0) return null;
  const shown = unread.slice(0, BANNER_MAX);
  const extra = unread.length - shown.length;

  return (
    <aside aria-label="Recent notifications" className="border-b border-line bg-accent-soft text-ink">
      <div className="flex flex-col gap-1 px-[clamp(12px,2.5vw,24px)] py-2">
        {shown.map((note) => (
          <div key={note.id} className="flex items-start gap-[10px] text-[14px]">
            <Icon name="bell" size={16} className="mt-[3px] flex-none text-accent" />
            <p className="min-w-0 flex-1">
              <span>{note.text}</span>
              {note.href ? (
                <>
                  {' '}
                  <Link
                    href={note.href}
                    onClick={() => feed.onRead?.(note.id)}
                    className="font-medium whitespace-nowrap text-accent no-underline hover:underline"
                  >
                    {note.linkLabel ?? 'Open'}
                  </Link>
                </>
              ) : null}
            </p>
            <IconButton
              icon="x"
              label="Dismiss this notification"
              className="-my-1 flex-none"
              onClick={() => feed.onRead?.(note.id)}
            />
          </div>
        ))}
        <div className="flex items-center gap-3 pl-[26px] text-[13px] text-muted">
          {extra > 0 ? <span>+{extra} more in the bell</span> : null}
          <span className="flex-1" />
          {feed.onReadAll && feed.unreadCount > 0 ? (
            <button
              type="button"
              className="font-medium text-accent hover:underline disabled:opacity-60"
              disabled={feed.readingAll}
              onClick={() => feed.onReadAll?.()}
            >
              {feed.readingAll ? 'Dismissing…' : 'Dismiss all'}
            </button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
