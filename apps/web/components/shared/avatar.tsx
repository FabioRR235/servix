import { cn } from "@/lib/utils"
import Image from "next/image"


type AvatarSize = "sm" | "md" | "lg"

interface AvatarProps {
  nome: string
  src?: string
  size?: AvatarSize
  className?: string
}


const sizeClasses: Record<AvatarSize, string> = {
  sm: "size-7 text-xs",
  md: "size-9 text-sm",
  lg: "size-14 text-lg",
}


function getInitials(nome: string): string {
  const partes = nome.trim().split(/\s+/)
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
  const initials = getInitials(nome)
  const bgColor = getColorFromName(nome)

  const base = cn(
    "relative inline-flex shrink-0 items-center justify-center",
    "rounded-full font-medium text-white select-none overflow-hidden",
    sizeClasses[size],
    bgColor,
    className
  )

  if (src) {
    return (
      <span className={base}>
        <Image
          src={src}
          alt={nome}
          className="absolute inset-0 h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = "none"
          }}
        />
        <span aria-hidden>{initials}</span>
      </span>
    )
  }

  return (
    <span className={base} role="img" aria-label={nome}>
      {initials}
    </span>
  )
}