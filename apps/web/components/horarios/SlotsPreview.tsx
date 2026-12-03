"use client";

import { useState, useMemo } from "react";
import { Eye, EyeOff, ChevronDown, ChevronUp } from "lucide-react";
import type { DayConfig } from "@/types";
import { generateSlots } from "./utils";

interface SlotsPreviewProps {
  day: DayConfig;
  intervalMins: number;
}

export function SlotsPreview({ day, intervalMins }: SlotsPreviewProps) {
  const slots = useMemo(() => generateSlots(day, intervalMins), [day, intervalMins]);
  const [show, setShow] = useState(false);

  if (slots.length === 0) return null;

  return (
    <div className="rounded-xl bg-primary/5 border border-primary/10 overflow-hidden">
      <button
        onClick={() => setShow(!show)}
        className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-medium text-primary"
      >
        <div className="flex items-center gap-1.5">
          {show ? <EyeOff size={13} /> : <Eye size={13} />}
          {slots.length} horários disponíveis
        </div>
        {show ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>

      {show && (
        <div className="px-3 pb-3 flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
          {slots.map((s) => (
            <span
              key={s}
              className="text-[10px] font-medium bg-primary/10 text-primary px-2 py-1 rounded-lg"
            >
              {s}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}