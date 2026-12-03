"use client";

import { Input } from "@/components/ui/input";
import type { Break } from "@/types";
import { TimeRangeInput } from "../ui/inputs/time-range-input";

interface BreakCardProps {
  brk: Break;
  onUpdate: (field: keyof Break, value: string) => void;
  onRemove: () => void;
}

/**
 * Single interval row inside a DayCard.
 * Time inputs use type="time" with step="60" for whole-minute steps.
 * The browser always renders 24 h format when `lang` attribute on <html> is "pt-BR".
 * If the OS insists on AM/PM, we enforce 24h via the `step` attribute and
 * controlled value normalisation in the parent.
 */
export function BreakCard({ brk, onUpdate }: BreakCardProps) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-accent/10 border border-accent/20 px-3 py-2.5 flex-wrap sm:flex-nowrap">
      {/* Label */}
      <Input
        value={brk.label}
        onChange={(e) => onUpdate("label", e.target.value)}
        placeholder="Nome"
        className="w-24 shrink-0 h-8 text-xs bg-transparent border-none shadow-none focus-visible:ring-0 px-0"
      />

      <TimeRangeInput
        start={brk.start}
        end={brk.end}
        onStartChange={(value) => onUpdate("start", value)}
        onEndChange={(value) => onUpdate("end", value)}
      />
    </div>
  );
}