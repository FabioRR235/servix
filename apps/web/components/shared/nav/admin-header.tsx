"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/shared/avatar";
import { MobileSidebar } from "@/components/shared/nav/sidebar";
import { useAuthStore } from "@/store/auth.store";

interface AdminHeaderProps {
  businessName?: string;
  logoUrl?: string | null;
  userName?: string | null;
  userImage?: string | null;
  onLogout?: () => void;
}

export function AdminHeader({
  businessName,
  logoUrl,
  userName,
  userImage,
  onLogout,
}: AdminHeaderProps) {
  const cliente = useAuthStore((s) => s.cliente);
  const setCliente = useAuthStore((s) => s.setCliente);
  const [loggingOut, setLoggingOut] = useState(false);

  const displayName = userName || cliente?.nome;

  async function handleLogout() {
    if (onLogout) {
      onLogout();
      return;
    }

    try {
      setLoggingOut(true);
      setCliente(null);
      await signOut({ callbackUrl: "/adminLogin" });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-background px-4">
      <MobileSidebar businessName={businessName} logoUrl={logoUrl} />

      <div className="flex-1" />

      <div className="flex items-center gap-3">
        {displayName && (
          <Link
            href="/admin/usuario"
            className="flex items-center gap-2 rounded-lg px-2 py-1 transition-colors hover:bg-muted"
          >
            <Avatar nome={displayName} src={userImage} size="sm" />
            <span className="hidden text-sm font-medium sm:block">
              {displayName}
            </span>
          </Link>
        )}

        <Button
          variant="ghost"
          size="icon"
          onClick={handleLogout}
          disabled={loggingOut}
          aria-label="Sair"
          title="Sair"
          className="cursor-pointer text-muted-foreground hover:text-foreground"
        >
          <LogOut className="size-4" />
        </Button>
      </div>
    </header>
  );
}
