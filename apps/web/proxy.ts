import { NextResponse } from "next/server";
import { auth } from "@/auth";

export const proxy = auth((req) => {
  const { pathname } = req.nextUrl;
  const isAuthenticated = Boolean(req.auth?.user?.businessId);
  const isSuperAdmin = Boolean(req.auth?.user?.isSuperAdmin);
  const isLoggedIn = Boolean(req.auth?.user?.id);

  if (pathname.startsWith("/api/super-admin")) {
    if (!isLoggedIn) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    if (!isSuperAdmin) {
      return NextResponse.json(
        { error: "Acesso restrito ao Super Admin" },
        { status: 403 },
      );
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/super-admin")) {
    if (!isLoggedIn) {
      const loginUrl = new URL("/adminLogin", req.nextUrl.origin);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (!isSuperAdmin) {
      return NextResponse.redirect(new URL("/admin/agenda", req.nextUrl.origin));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/admin")) {
    if (!isAuthenticated) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/adminLogin", req.nextUrl.origin);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
});

export default proxy;

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/super-admin/:path*",
    "/api/super-admin/:path*",
  ],
};
