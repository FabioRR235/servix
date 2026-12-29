"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"

type AvatarSize = "sm" | "md" | "lg"

interface AvatarProps {
  nome: string
  src?: string | null
  size?: AvatarSize
  className?: string
}

const sizeClasses: Record<AvatarSize, string> = {
  sm: "size-7 text-xs",
  md: "size-9 text-sm",
  lg: "size-14 text-lg",
}

function getInitials(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return "?"
  if (partes.length === 1) {
    return partes[0].slice(0, 2).toUpperCase()
  }
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
}

const PALETTE = [
  "bg-rose-400",
  "bg-pink-400",
  "bg-fuchsia-400",
  "bg-purple-400",
  "bg-violet-400",
  "bg-indigo-400",
  "bg-blue-400",
  "bg-cyan-400",
  "bg-teal-400",
  "bg-emerald-400",
  "bg-amber-400",
  "bg-orange-400",
]

function getColorFromName(nome: string): string {
  const hash = nome
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return PALETTE[hash % PALETTE.length]
}

export function Avatar({ nome, src, size = "md", className }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const initials = getInitials(nome)
  const bgColor = getColorFromName(nome)
  const showImage = Boolean(src && src !== failedSrc)

  const base = cn(
    "relative inline-flex shrink-0 items-center justify-center",
    "rounded-full font-medium text-white select-none overflow-hidden",
    sizeClasses[size],
    bgColor,
    className
  )

  if (showImage && src) {
    return (
      <span className={base}>
        <span aria-hidden>{initials}</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={nome}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      </span>
    )
  }

  return (
    <span className={base} role="img" aria-label={nome}>
      {initials}
    </span>
  )
}
