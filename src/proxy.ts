import { NextResponse, type NextRequest } from 'next/server';
import { LOGIN_PATH, ROLE_COOKIE, ROLE_HOME, parseRole, requiredRole } from '@/lib/routes';

/**
 * Role-based navigation: sends each visitor to the area their role may open.
 * The role comes from the `lc_role` hint cookie the API sets at login. It is a convenience, not security:
 * the signed-in layouts confirm the session with the API, and the API enforces the same rules on every call.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const role = parseRole(request.cookies.get(ROLE_COOKIE)?.value);
  const redirect = (to: string) => NextResponse.redirect(new URL(to, request.url));

  if (pathname === '/') return redirect(role ? ROLE_HOME[role] : LOGIN_PATH);

  const needed = requiredRole(pathname);
  if (needed === null) return NextResponse.next();
  if (!role) return redirect(LOGIN_PATH);
  const allowed = needed === 'any' || (Array.isArray(needed) ? needed.includes(role) : needed === role);
  if (!allowed) return redirect(ROLE_HOME[role]);
  return NextResponse.next();
}

export const config = {
  // Everything except Next.js internals and static files.
  matcher: ['/((?!_next/|favicon.ico|.*\\.[a-z0-9]+$).*)'],
};
