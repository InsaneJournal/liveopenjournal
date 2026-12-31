import { NextResponse, type NextRequest } from "next/server";
import { PREFS_COOKIE, PREFS_COOKIE_PATH, prefsCookieValue, resolvePrefs } from "./lib/allpics";

/**
 * Remembers the gallery layout when a link picks one. The cookie is
 * per browser, not per account, so the choice survives signing out.
 */
export function proxy(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const pagesize = params.get("pagesize") ?? undefined;
  const cols = params.get("cols") ?? undefined;
  const response = NextResponse.next();
  if (pagesize === undefined && cols === undefined) {
    return response;
  }
  const prefs = resolvePrefs({ pagesize, cols }, request.cookies.get(PREFS_COOKIE)?.value);
  response.cookies.set(PREFS_COOKIE, prefsCookieValue(prefs), {
    path: PREFS_COOKIE_PATH,
    maxAge: 365 * 24 * 60 * 60,
    ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
  });
  return response;
}

export const config = {
  matcher: ["/allpics.bml", "/allpics"],
};
