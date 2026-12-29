
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarNav } from "@/components/shared/nav/sidebar-nav";
import { cn } from "@/lib/utils";

import type { SessionRole } from "@/auth";

type SidebarBrandingProps = {
  businessName?: string;
  logoUrl?: string | null;
  compact?: boolean;
  userRole?: SessionRole;
  onNavigate?: () => void;
};

function SidebarLogo({
  businessName,
  logoUrl,
  compact = false,
  onNavigate,
}: SidebarBrandingProps) {
  const displayName = businessName || "Servix";

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6",
        compact ? "py-2" : "py-5",
      )}
    >
      <Link
        href="/admin"
        onClick={() => onNavigate?.()}
        className="flex flex-col items-center gap-1"
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt={displayName}
            className={cn(
              "rounded-xl border border-border bg-card object-contain p-1",
              compact ? "h-10 w-10" : "h-14 w-14",
            )}
          />
        ) : (
          <Image
            src="/logo-servix.png"
            alt={displayName}
            width={160}
            height={56}
            className={cn(
              "w-auto object-contain",
              compact ? "h-9 max-w-[120px]" : "h-11 max-w-[148px]",
            )}
            priority
          />
        )}

        <h1
          className={cn(
            "text-primary font-bold text-center leading-tight",
            compact ? "text-lg" : "text-2xl",
          )}
        >
          {displayName}
        </h1>

        <p className="text-primary text-[10px] text-center">
          SEU NEGÓCIO, NA PALMA DA MÃO
        </p>
      </Link>
    </div>
  );
}

export function Sidebar({
  businessName,
  logoUrl,
  userRole,
}: SidebarBrandingProps) {
  return (
    <div className="hidden lg:block w-60 shrink-0">
      <aside className="fixed left-0 top-0 h-screen w-60 border-r border-border bg-background flex flex-col">
        <SidebarLogo
          businessName={businessName}
          logoUrl={logoUrl}
        />

        <div className="flex-1 overflow-y-auto">
          <SidebarNav role={userRole} />
        </div>
      </aside>
    </div>
  );
}

export function MobileSidebar({
  businessName,
  logoUrl,
  userRole,
}: SidebarBrandingProps) {
  const [openedForPath, setOpenedForPath] = useState<string | null>(null);
  const pathname = usePathname();
  const open = openedForPath === pathname;

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpenedForPath(pathname)}
        aria-label="Abrir menu"
        className="lg:hidden cursor-pointer"
      >
        <Menu className="size-5" />
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setOpenedForPath(null)}
          aria-hidden
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50",
          "flex h-dvh max-h-dvh w-70 flex-col",
          "overflow-hidden border-r border-border bg-background",
          "transition-transform duration-200 ease-in-out lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Cabeçalho */}
        <div className="relative shrink-0 pt-3">
          <Button
            variant="default"
            size="icon"
            onClick={() => setOpenedForPath(null)}
            aria-label="Fechar menu"
            className="absolute right-3 top-3 z-10 size-8 cursor-pointer"
          >
            <X className="size-4 text-primary-foreground" />
          </Button>

          <SidebarLogo
            businessName={businessName}
            logoUrl={logoUrl}
            compact
            onNavigate={() => setOpenedForPath(null)}
          />
        </div>

        {/* Navegação */}
        <div className="min-h-0 flex-1 overflow-hidden px-1 pb-2">
          <SidebarNav
            role={userRole}
            onNavigate={() => setOpenedForPath(null)}
          />
        </div>
      </aside>
    </>
  );
}
