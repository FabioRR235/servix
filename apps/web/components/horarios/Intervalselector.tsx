"use client";

import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { INTERVAL_OPTIONS } from "./contants";

interface IntervalSelectorProps {
  value: number;
  onChange: (value: number) => void;
}

export function IntervalSelector({ value, onChange }: IntervalSelectorProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Zap size={15} className="text-primary" />
        <h2 className="text-sm font-semibold">Intervalo entre agendamentos</h2>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {INTERVAL_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={value === opt.value}
            className={cn(
              "py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer",
              value === opt.value
                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                : "bg-background border-border text-foreground hover:border-primary/50",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}