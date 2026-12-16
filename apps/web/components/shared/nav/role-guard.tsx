"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { SessionRole } from "@/auth";
import { ADMIN_ROUTES } from "@/constants/routes/admin";

export function RoleGuard({
  role,
  children,
}: {
  role?: SessionRole;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const matchedRoute = ADMIN_ROUTES.find(
    (route) => pathname === route.href || pathname.startsWith(`${route.href}/`),
  );

  const isForbidden =
    role === "STAFF" &&
    matchedRoute?.roles &&
    !matchedRoute.roles.includes("STAFF");

  useEffect(() => {
    if (isForbidden) {
      router.replace("/admin/agenda");
    }
  }, [isForbidden, router]);

  if (isForbidden) {
    return null;
  }

  return <>{children}</>;
}
