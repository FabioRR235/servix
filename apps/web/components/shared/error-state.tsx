"use client"

import { AlertCircle, RefreshCw, WifiOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"


type ErrorVariant = "page" | "section" | "inline"
type ErrorKind = "generic" | "network" | "notfound"

interface ErrorStateProps {
  variant?: ErrorVariant
  kind?: ErrorKind
  message?: string
  onRetry?: () => void
  className?: string
}


const kindConfig = {
  generic: {
    icon: AlertCircle,
    title: "Algo deu errado",
    description: "Ocorreu um erro inesperado. Tente novamente.",
  },
  network: {
    icon: WifiOff,
    title: "Sem conexão",
    description: "Verifique sua internet e tente novamente.",
  },
  notfound: {
    icon: AlertCircle,
    title: "Não encontrado",
    description: "O conteúdo que você procura não existe ou foi removido.",
  },
} satisfies Record<ErrorKind, { icon: React.ElementType; title: string; description: string }>


export function ErrorState({
  variant = "section",
  kind = "generic",
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  const { icon: Icon, title, description } = kindConfig[kind]


  if (variant === "inline") {
    return (
      <div
        role="alert"
        className={cn(
          "flex items-center gap-2 rounded-lg border border-destructive/30",
          "bg-destructive/5 px-3 py-2 text-sm text-destructive",
          className
        )}
      >
        <Icon className="size-4 shrink-0" strokeWidth={1.5} />
        <span className="flex-1">{message ?? description}</span>
        {onRetry && (
          <button
            onClick={onRetry}
            className="shrink-0 text-destructive/70 hover:text-destructive transition-colors"
            aria-label="Tentar novamente"
          >
            <RefreshCw className="size-3.5" />
          </button>
        )}
      </div>
    )
  }


  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-4 text-center",
        variant === "page" ? "min-h-[60vh] px-6" : "py-12 px-4",
        className
      )}
    >
      <div className="flex size-16 items-center justify-center rounded-full bg-destructive/10">
        <Icon className="size-8 text-destructive" strokeWidth={1.5} />
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="max-w-xs text-sm text-muted-foreground">
          {message ?? description}
        </p>
      </div>

      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="mr-2 size-3.5" />
          Tentar novamente
        </Button>
      )}
    </div>
  )
}