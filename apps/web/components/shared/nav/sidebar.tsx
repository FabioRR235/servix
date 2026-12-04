"use client";

import { useState } from "react";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarNav } from "@/components/shared/nav/sidebar-nav";
import { cn } from "@/lib/utils";
import Link from "next/link";

type SidebarBrandingProps = {
  businessName?: string;
  logoUrl?: string | null;
};

function SidebarLogo({ businessName, logoUrl }: SidebarBrandingProps) {
  const displayName = businessName || "Servix";

  return (
    <div className="flex flex-col justify-content-xl-center items-center px-6 py-5">
      <Link href="/admin" className="flex flex-col items-center gap-1.5">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt={displayName}
            className="h-14 w-14 rounded-xl border border-border object-cover"
          />
        ) : (
          <Image
            src="/logo-servix.png"
            alt={displayName}
            width={120}
            height={40}
            className="h-auto w-auto"
            priority
          />
        )}

        <h1 className="text-primary text-2xl font-bold text-center leading-tight">
          {displayName}
        </h1>
        <p className="text-primary text-[11px] text-center">
          SEU NEGÓCIO, NA PALMA DA MÃO
        </p>
      </Link>
    </div>
  );
}

export function Sidebar({ businessName, logoUrl }: SidebarBrandingProps) {
  return (
    <div className="hidden lg:block w-60 shrink-0">
      <aside className="fixed left-0 top-0 h-screen w-60 border-r border-border bg-background flex flex-col">
        <SidebarLogo businessName={businessName} logoUrl={logoUrl} />

        <div className="flex-1 overflow-y-auto">
          <SidebarNav />
        </div>
      </aside>
    </div>
  );
}

export function MobileSidebar({ businessName, logoUrl }: SidebarBrandingProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label="Abrir menu"
        className="lg:hidden cursor-pointer"
      >
        <Menu className="size-5 cursor-pointer" />
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-70 flex-col border-r border-border bg-background",
          "transition-transform duration-200 ease-in-out lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex flex-col-reverse items-center justify-between px-4 py-5">
          <SidebarLogo businessName={businessName} logoUrl={logoUrl} />
          <Button
            variant="default"
            size="icon"
            onClick={() => setOpen(false)}
            aria-label="Fechar menu"
            className="cursor-pointer"
          >
            <X className="size-4 text-primary-foreground" />
          </Button>
        </div>
        <SidebarNav />
      </div>
    </>
  );
}
