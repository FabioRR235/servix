"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { SessionRole } from "@/auth";
import { cn } from "@/lib/utils";
import { ADMIN_ROUTES } from "@/constants/routes/admin";

export function SidebarNav({
  role = "ADMIN",
  onNavigate,
}: {
  role?: SessionRole;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const visibleRoutes = ADMIN_ROUTES.filter(
    (route) => !route.roles || route.roles.includes(role),
  );

  return (
    <nav className="flex flex-col gap-1 px-3">
      {visibleRoutes.map(({ label, href, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            onClick={() => onNavigate?.()}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-md font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {Icon && <Icon className="size-6 shrink-0" strokeWidth={1.5} />}

            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
