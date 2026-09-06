import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// The access token lives in an HTTP-only cookie — middleware can only check for
// its presence, not validate it. Real validation happens on the backend.
//
// The admin check for /panel deliberately does NOT live here: middleware can
// only read cookies, and any role cookie it could read would be editable by the
// client. app/panel/layout.tsx resolves the role from GET /me instead, and the
// backend's AdminMiddleware remains the actual authorization boundary.
export function middleware(request: NextRequest) {
  if (request.cookies.get("access_token")) {
    return NextResponse.next();
  }

  // Preserve where they were going so signing in resumes the flow instead of
  // dumping them on the home page mid-booking.
  const login = new URL("/login", request.url);
  login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/bookings/:path*", "/panel/:path*", "/trips/:id/seats"],
};
