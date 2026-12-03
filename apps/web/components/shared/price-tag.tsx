import { cn } from "@/lib/utils"


type PriceTagVariant = "default" | "total" | "strikethrough"
type PriceTagSize = "sm" | "md" | "lg"

interface PriceTagProps {
  value: number
  variant?: PriceTagVariant
  size?: PriceTagSize
  className?: string
}


const sizeClasses: Record<PriceTagSize, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-xl",
}

const variantClasses: Record<PriceTagVariant, string> = {
  default: "text-foreground",
  total: "text-foreground font-semibold",
  strikethrough: "text-muted-foreground line-through",
}


const formatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

export function formatCurrency(value: number): string {
  return formatter.format(value)
}


export function PriceTag({
  value,
  variant = "default",
  size = "md",
  className,
}: PriceTagProps) {
  return (
    <span
      className={cn(
        "tabular-nums tracking-tight",
        sizeClasses[size],
        variantClasses[variant],
        className
      )}
    >
      {formatCurrency(value)}
    </span>
  )
}