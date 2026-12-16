"use client";

import { Check, X } from "lucide-react";
import { getPasswordRequirements } from "@/lib/validations/password";
import { cn } from "@/lib/utils";

type PasswordRequirementsProps = {
  password: string;
  className?: string;
};

export function PasswordRequirements({
  password,
  className,
}: PasswordRequirementsProps) {
  const requirements = getPasswordRequirements(password);

  return (
    <ul className={cn("space-y-1.5 text-xs", className)} aria-live="polite">
      {requirements.map((req) => (
        <li
          key={req.id}
          className={cn(
            "flex items-center gap-2 transition-colors",
            req.met ? "text-emerald-600" : "text-muted-foreground",
          )}
        >
          {req.met ? (
            <Check className="size-3.5 shrink-0" aria-hidden />
          ) : (
            <X className="size-3.5 shrink-0" aria-hidden />
          )}
          <span>{req.label}</span>
        </li>
      ))}
    </ul>
  );
}
