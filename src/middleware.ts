import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // Super admin routes — only SUPER_ADMIN
    if (pathname.startsWith("/admin") && token?.role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    // Clinic routes — need clinicSlug match (except super admin)
    if (pathname.startsWith("/clinica/") && token?.role !== "SUPER_ADMIN") {
      const slugInUrl = pathname.split("/")[2];
      if (token?.clinicSlug !== slugInUrl) {
        return NextResponse.redirect(new URL("/login", req.url));
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: ["/admin/:path*", "/clinica/:path*"],
};
