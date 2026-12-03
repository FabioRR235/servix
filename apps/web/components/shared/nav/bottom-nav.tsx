"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { CalendarPlus, User, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

const NAV_ITEMS: NavItem[] = [
  { label: "Agendar", href: "/agendar", icon: CalendarPlus },
  { label: "Perfil", href: "/perfil", icon: User },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-sm supports-backdrop-blur:bg-background/80">
      <div className="mx-auto grid h-20 w-full max-w-md grid-cols-3 items-center">
        {NAV_ITEMS.map(({ label, href, icon: Icon }, index) => {
          const active = pathname.startsWith(href)

          return (
            <div key={href} className={index === 1 ? "contents" : ""}>
              {index === 1 && (
                <div className="flex items-center justify-center">
                  <Image
                    src="/logo-beluxis.png"
                    alt="Beluxis"
                    width={100}
                    height={60}
                    priority
                    className="h-14 w-auto object-contain"
                  />
                </div>
              )}

              <Link
                href={href}
                className="flex flex-col items-center justify-center gap-1 transition-colors"
              >
                <Icon
                  className={cn(
                    "size-7 transition-colors",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                  strokeWidth={active ? 2.4 : 1.8}
                />

                <span
                  className={cn(
                    "text-xs font-semibold transition-colors",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {label}
                </span>
              </Link>
            </div>
          )
        })}
      </div>
    </nav>
  )
}