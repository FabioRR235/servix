import * as React from "react"

type FormFieldProps = {
  label?: string
  error?: string
  children: React.ReactNode
}

export function FormField({ label, error, children }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-medium">
          {label}
        </label>
      )}

      {children}

      {error && (
        <span className="text-sm text-destructive">
          {error}
        </span>
      )}
    </div>
  )
}