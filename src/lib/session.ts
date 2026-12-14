import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { Me, Role } from '@/contract';
import { isApiError } from './api';
import { serverApi } from './api-server';
import { LOGIN_PATH, ROLE_HOME } from './routes';

/** The signed-in user as the web app sees it. */
export interface Session {
  role: Role;
  /** Person's name, shown in the top bar. */
  name: string;
  /** Buyer organisation or lab name; for admins, the team. */
  orgName: string;
  email: string;
  /** The buyer's default site, the origin of search distances. Null for lab and admin. */
  siteLabel: string | null;
}

const ADMIN_ORG_NAME = 'Lab Connect operations';

/** The web app's view of the API's "current user" answer. */
export function sessionFromMe(me: Me): Session {
  return {
    role: me.user.role,
    name: me.user.name,
    orgName: me.labSite?.name ?? me.organisation?.legalName ?? ADMIN_ORG_NAME,
    email: me.user.email,
    siteLabel: me.defaultSite?.label ?? null,
  };
}

/**
 * The current session, confirmed with the API's "current user" endpoint, or null when nobody is
 * signed in. Server only; one API call per request however often it is awaited.
 *
 * Reads the request's cookies, so under Cache Components it must be awaited inside a <Suspense> boundary.
 * An API failure other than "not signed in" is thrown, so an outage shows the error page, not the login page.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  try {
    return sessionFromMe(await serverApi('authMe'));
  } catch (error) {
    if (isApiError(error) && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
});

/**
 * The session of a page that needs one. Nobody signed in: redirects to the login page.
 * Signed in with a role other than `role` (or outside the `role` list): redirects to that
 * user's own home. The admin area passes both administrator tiers.
 */
export async function requireSession(role?: Role | readonly Role[]): Promise<Session> {
  const session = await getSession();
  if (!session) redirect(LOGIN_PATH);
  const allowed = role === undefined || (Array.isArray(role) ? role.includes(session.role) : session.role === role);
  if (!allowed) redirect(ROLE_HOME[session.role]);
  return session;
}
