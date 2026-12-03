"use client";

import { ChevronDown, ChevronUp, Copy, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { BreakCard } from "./BreakCard";
import { DAYS, PRESET_BREAKS } from "./contants";
import type { Break, DayConfig, DayStatus } from "@/types";
import { TimeInput } from "../ui/inputs/time-input";

interface DayCardProps {
  dayKey: string;
  label: string;
  config: DayConfig;
  status: DayStatus;
  isExpanded: boolean;
  intervalMins: number;
  copySource: string | null;

  onToggleExpand: () => void;
  onToggleActive: () => void;
  onToggleBlock: () => void;
  onAddBreak: (preset?: (typeof PRESET_BREAKS)[number]) => void;
  onUpdateBreak: (breakId: string, field: keyof Break, value: string) => void;
  onRemoveBreak: (breakId: string) => void;
  onStartCopy: () => void;
  onCancelCopy: () => void;
  onCopyToAll: () => void;
  onCopyToDay: (targetKey: string) => void;
  onTimeChange: (field: "open" | "close", value: string) => void;
}

export function DayCard({
  dayKey,
  label,
  config: d,
  status,
  isExpanded,
  copySource,
  onToggleExpand,
  onToggleActive,
  onUpdateBreak,
  onRemoveBreak,
  onStartCopy,
  onCancelCopy,
  onCopyToAll,
  onCopyToDay,
  onTimeChange,
}: DayCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border transition-all overflow-hidden",
        status === "blocked"
          ? "border-destructive/30 bg-destructive/5"
          : status === "inactive"
            ? "border-border/40 bg-muted/30"
            : isExpanded
              ? "border-primary/30 bg-card shadow-sm"
              : "border-border bg-card",
      )}
    >
      {/* ── Header ── */}
      <button
        onClick={onToggleExpand}
        className="w-full flex items-center gap-3 px-4 py-3.5"
      >
        <div
          className={cn(
            "w-2 h-2 rounded-full shrink-0",
            status === "active"
              ? "bg-green-500"
              : status === "blocked"
                ? "bg-destructive"
                : "bg-muted-foreground/30",
          )}
        />

        <div className="flex-1 flex items-center gap-2 min-w-0">
          <span
            className={cn(
              "text-sm font-semibold truncate",
              status === "inactive" && "text-muted-foreground",
            )}
          >
            {label}
          </span>
          {status === "blocked" && (
            <Badge variant="destructive" className="text-[10px] h-4 px-1.5">
              Bloqueado
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {d.active && !d.blocked && (
            <span className="text-md text-muted-foreground font-medium">
              {d.open}–{d.close}
            </span>
          )}
          {!d.active && (
            <span className="text-md text-muted-foreground">Fechado</span>
          )}
          {isExpanded ? (
            <ChevronUp size={15} className="text-muted-foreground" />
          ) : (
            <ChevronDown size={15} className="text-muted-foreground" />
          )}
        </div>
      </button>

      {/* ── Expanded body ── */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-border/30 pt-4">
          {/* Active toggle + block button */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Switch
                checked={d.active}
                onCheckedChange={onToggleActive}
                className="cursor-pointer"
              />
              <span className="text-sm text-foreground">
                {d.active ? "Ativo" : "Inativo (fechado)"}
              </span>
            </div>
          </div>

          {d.active && !d.blocked && (
            <>
              {/* ── Work hours ── */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
                  Expediente
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1 space-y-1">
                    <span className="text-md text-muted-foreground">
                      Início
                    </span>
                    <TimeInput
                      value={d.open}
                      onChange={(value) => onTimeChange("open", value)}
                    />
                  </div>
                  <div className="flex-1 space-y-1">
                    <span className="text-md text-muted-foreground">Fim</span>
                    <TimeInput
                      value={d.close}
                      onChange={(val) => onTimeChange("close", val)}
                    />
                  </div>
                </div>
              </div>

              {/* ── Breaks ── */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
                  Intervalo
                </label>

                {d.breaks.map((brk) => (
                  <BreakCard
                    key={brk.id}
                    brk={brk}
                    onUpdate={(field, value) =>
                      onUpdateBreak(brk.id, field, value)
                    }
                    onRemove={() => onRemoveBreak(brk.id)}
                  />
                ))}
              </div>

              {/* ── Copy section ── */}
              <div className="pt-2 border-t border-border/20">
                {copySource === dayKey ? (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">
                      Copiar configuração para:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={onCopyToAll}
                        className="text-[11px] font-semibold text-primary-foreground bg-primary px-3 py-1.5 rounded-lg"
                      >
                        Todos os dias
                      </button>
                      {DAYS.filter((dd) => dd.key !== dayKey).map((dd) => (
                        <button
                          key={dd.key}
                          onClick={() => onCopyToDay(dd.key)}
                          className="text-[11px] font-medium text-foreground bg-secondary hover:bg-secondary/70 px-2.5 py-1.5 rounded-lg transition-colors"
                        >
                          {dd.short}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={onCancelCopy}
                      className="text-[11px] text-muted-foreground underline"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={onStartCopy}
                    className="flex items-center gap-1.5 text-md font-medium text-primary hover:text-primary/70 transition-colors"
                  >
                    <Copy size={12} />
                    Copiar para outros dias
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
