"use client"

import { LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar } from "@/components/shared/avatar"
import { MobileSidebar } from "@/components/shared/nav/sidebar"
import { useAuthStore } from "@/store/auth.store"


interface AdminHeaderProps {
  onLogout?: () => void
}


export function AdminHeader({ onLogout }: AdminHeaderProps) {
  const cliente = useAuthStore((s) => s.cliente)

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-background px-4">
      {/* Hambúrguer (só mobile) */}
      <MobileSidebar />

      {/* Spacer — empurra o lado direito */}
      <div className="flex-1" />

      {/* Usuário + logout */}
      <div className="flex items-center gap-3">
        {cliente && (
          <>
            <Avatar nome={cliente.nome} size="sm" />
            <span className="hidden text-sm font-medium sm:block">
              {cliente.nome}
            </span>
          </>
        )}

        <Button
          variant="ghost"
          size="icon"
          onClick={onLogout}
          aria-label="Sair"
          className="text-muted-foreground hover:text-foreground"
        >
          <LogOut className="size-4" />
        </Button>
      </div>
    </header>
  )
}