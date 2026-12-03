"use client";

import { cn } from "@/lib/utils";
import { DayCard } from "./DayCard";
import { DAYS, PRESET_BREAKS } from "./contants";
import type { Break, DayStatus, WeekConfig } from "@/types";

interface DayListProps {
  config: WeekConfig;
  expanded: string | null;
  intervalMins: number;
  copySource: string | null;
  getDayStatus: (key: string) => DayStatus;

  onToggleExpand: (key: string) => void;
  onToggleActive: (key: string) => void;
  onToggleBlock: (key: string) => void;
  onAddBreak: (dayKey: string, preset?: (typeof PRESET_BREAKS)[number]) => void;
  onUpdateBreak: (dayKey: string, breakId: string, field: keyof Break, value: string) => void;
  onRemoveBreak: (dayKey: string, breakId: string) => void;
  onStartCopy: (dayKey: string) => void;
  onCancelCopy: () => void;
  onCopyToAll: (dayKey: string) => void;
  onCopyToDay: (sourceKey: string, targetKey: string) => void;
  onTimeChange: (dayKey: string, field: "open" | "close", value: string) => void;
}

export function DayList({
  config,
  expanded,
  intervalMins,
  copySource,
  getDayStatus,
  onToggleExpand,
  onToggleActive,
  onToggleBlock,
  onAddBreak,
  onUpdateBreak,
  onRemoveBreak,
  onStartCopy,
  onCancelCopy,
  onCopyToAll,
  onCopyToDay,
  onTimeChange,
}: DayListProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* ── Week overview pills ── */}
      <div className="flex gap-1.5 justify-between">
        {DAYS.map((day) => {
          const status = getDayStatus(day.key);
          const isExpanded = expanded === day.key;

          return (
            <button
              key={day.key}
              onClick={() => onToggleExpand(day.key)}
              className={cn(
                "flex-1 py-2.5 rounded-xl text-md font-bold transition-all cursor-pointer",
                isExpanded
                  ? "bg-primary text-primary-foreground shadow-md"
                  : status === "active"
                    ? "bg-transparent text-primary border border-dashed border-primary"
                    : status === "blocked"
                      ? "bg-destructive/10 text-destructive"
                      : "bg-muted text-muted-foreground border border-muted",
              )}
            >
              {day.short}
            </button>
          );
        })}
      </div>

      {/* ── Day cards ── */}
      {DAYS.map((day) => (
        <DayCard
          key={day.key}
          dayKey={day.key}
          label={day.label}
          config={config[day.key]}
          status={getDayStatus(day.key)}
          isExpanded={expanded === day.key}
          intervalMins={intervalMins}
          copySource={copySource}
          onToggleExpand={() => onToggleExpand(day.key)}
          onToggleActive={() => onToggleActive(day.key)}
          onToggleBlock={() => onToggleBlock(day.key)}
          onAddBreak={(preset) => onAddBreak(day.key, preset)}
          onUpdateBreak={(breakId, field, value) =>
            onUpdateBreak(day.key, breakId, field, value)
          }
          onRemoveBreak={(breakId) => onRemoveBreak(day.key, breakId)}
          onStartCopy={() => onStartCopy(day.key)}
          onCancelCopy={onCancelCopy}
          onCopyToAll={() => onCopyToAll(day.key)}
          onCopyToDay={(targetKey) => onCopyToDay(day.key, targetKey)}
          onTimeChange={(field, value) => onTimeChange(day.key, field, value)}
        />
      ))}
    </div>
  );
}