"use client";

import { useState, useCallback } from "react";
import { CalendarOff, Info, RotateCcw, Save } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

import { InfoRapidas } from "@/components/horarios/Inforapidas";
import { DayList } from "@/components/horarios/DayList";
import { BlockedDates } from "@/components/horarios/BlockedDates";

import { DEFAULT_CONFIG, DAYS } from "@/components/horarios/contants";
import {
  uid,
  validateTime,
  hasOverlap,
  timeToMinutes,
} from "@/components/horarios/utils";
import type { Break, BlockedDate, DayStatus, WeekConfig } from "@/types";
import { PRESET_BREAKS } from "@/components/horarios/contants";

/* ─────────────────────────────────────────
   Toast
───────────────────────────────────────── */
import { X, Check } from "lucide-react";
import { cn } from "@/lib/utils";

function Toast({
  message,
  type = "success",
  onClose,
}: {
  message: string;
  type?: "success" | "error";
  onClose: () => void;
}) {
  return (
    <div
      className={cn(
        "fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white animate-in slide-in-from-bottom-4",
        type === "success" ? "bg-green-600" : "bg-destructive",
      )}
    >
      {type === "success" ? <Check size={14} /> : <X size={14} />}
      {message}
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100">
        <X size={12} />
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────
   Page
───────────────────────────────────────── */
export default function HorariosPage() {
  // ── State ──────────────────────────────────────────────────────────────────
  const [config, setConfig] = useState<WeekConfig>(DEFAULT_CONFIG);
  const [expanded, setExpanded] = useState<string | null>("seg");
  const [intervalMins, setIntervalMins] = useState(30);
  const [blockHolidays, setBlockHolidays] = useState(true);
  const [copySource, setCopySource] = useState<string | null>(null);
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // ── Toast helper ───────────────────────────────────────────────────────────
  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
    },
    [],
  );

  // ── Day config updater ─────────────────────────────────────────────────────
  const update = useCallback(
    (key: string, partial: Partial<WeekConfig[string]>) => {
      setConfig((prev) => ({ ...prev, [key]: { ...prev[key], ...partial } }));
    },
    [],
  );

  // ── Day status ─────────────────────────────────────────────────────────────
  const getDayStatus = useCallback(
    (key: string): DayStatus => {
      const d = config[key];
      if (!d.active) return "inactive";
      if (d.blocked) return "blocked";
      return "active";
    },
    [config],
  );

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleToggleActive = useCallback(
    (key: string) => {
      const day = config[key];
      update(key, {
        active: !day.active,
        ...(!day.active ? { open: "09:00", close: "18:00" } : {}),
      });
    },
    [config, update],
  );

  const handleToggleBlock = useCallback(
    (key: string) => {
      update(key, { blocked: !config[key].blocked });
    },
    [config, update],
  );

  const handleTimeChange = useCallback(
    (key: string, field: "open" | "close", value: string) => {
      update(key, { [field]: value });
    },
    [update],
  );

  const handleAddBreak = useCallback(
    (key: string, preset?: (typeof PRESET_BREAKS)[number]) => {
      const day = config[key];
      const start = preset?.start ?? "12:00";
      const end = preset?.end ?? "13:00";
      const label = preset?.label ?? "Intervalo";
      const ns = timeToMinutes(start);
      const ne = timeToMinutes(end);

      if (!validateTime(start, end)) {
        showToast("Horário de fim deve ser após o início", "error");
        return;
      }
      if (hasOverlap(day.breaks, ns, ne)) {
        showToast("Este intervalo sobrepõe outro existente", "error");
        return;
      }
      update(key, {
        breaks: [...day.breaks, { id: uid(), start, end, label }],
      });
    },
    [config, update, showToast],
  );

  const handleUpdateBreak = useCallback(
    (dayKey: string, breakId: string, field: keyof Break, value: string) => {
      const day = config[dayKey];
      const updated = day.breaks.map((b) =>
        b.id === breakId ? { ...b, [field]: value } : b,
      );

      if (field === "start" || field === "end") {
        const target = updated.find((b) => b.id === breakId)!;
        if (!validateTime(target.start, target.end)) {
          showToast("Horário inválido", "error");
          return;
        }
        const ns = timeToMinutes(target.start);
        const ne = timeToMinutes(target.end);
        if (hasOverlap(updated, ns, ne, breakId)) {
          showToast("Sobreposição de intervalos", "error");
          return;
        }
      }
      update(dayKey, { breaks: updated });
    },
    [config, update, showToast],
  );

  const handleRemoveBreak = useCallback(
    (dayKey: string, breakId: string) => {
      update(dayKey, {
        breaks: config[dayKey].breaks.filter((b) => b.id !== breakId),
      });
    },
    [config, update],
  );

  const handleCopyToAll = useCallback(
    (sourceKey: string) => {
      const source = config[sourceKey];
      const newConfig = { ...config };
      DAYS.forEach((d) => {
        if (d.key !== sourceKey)
          newConfig[d.key] = {
            ...source,
            breaks: source.breaks.map((b) => ({ ...b, id: uid() })),
          };
      });
      setConfig(newConfig);
      setCopySource(null);
      showToast(
        `Config de ${DAYS.find((d) => d.key === sourceKey)?.short} copiada para todos`,
      );
    },
    [config, showToast],
  );

  const handleCopyToDay = useCallback(
    (sourceKey: string, targetKey: string) => {
      const source = config[sourceKey];
      setConfig((prev) => ({
        ...prev,
        [targetKey]: {
          ...source,
          breaks: source.breaks.map((b) => ({ ...b, id: uid() })),
        },
      }));
      setCopySource(null);
      showToast("Configuração copiada!");
    },
    [config, showToast],
  );

  const handleApplyPreset = () => {
    setConfig(DEFAULT_CONFIG);
    showToast("Horário padrão (09:00–18:00) aplicado");
  };

  const handleSave = () => {
    for (const day of DAYS) {
      const d = config[day.key];
      if (d.active && !d.blocked && !validateTime(d.open, d.close)) {
        showToast(`${day.label}: fechamento deve ser após abertura`, "error");
        return;
      }
    }
    showToast("Horários salvos com sucesso!");
  };

  // ── Derived ────────────────────────────────────────────────────────────────
  const activeDaysCount = DAYS.filter(
    (d) => getDayStatus(d.key) === "active",
  ).length;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6 pb-24">
      {/* Page title */}
      <div className="flex items-center justify-between gap-2 flex-col lg:flex-row">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Horários</h1>
          <p className="text-sm text-muted-foreground">
            Configure sua agenda de atendimento.
          </p>
        </div>
        <button
          onClick={handleApplyPreset}
          className="flex items-center gap-1.5 text-md font-medium text-primary bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-full transition-colors"
        >
          <RotateCcw size={18} />
          Padrão 9–18h
        </button>
      </div>

      {/* Info rápidas */}
      <InfoRapidas
        activeDaysCount={activeDaysCount}
        intervalMins={intervalMins}
        blockedDatesCount={blockedDates.length}
      />

      {/* Interval selector */}
      {/* <IntervalSelector value={intervalMins} onChange={setIntervalMins} /> */}

      {/* Day list */}
      <DayList
        config={config}
        expanded={expanded}
        intervalMins={intervalMins}
        copySource={copySource}
        getDayStatus={getDayStatus}
        onToggleExpand={(key) => setExpanded(expanded === key ? null : key)}
        onToggleActive={handleToggleActive}
        onToggleBlock={handleToggleBlock}
        onAddBreak={handleAddBreak}
        onUpdateBreak={handleUpdateBreak}
        onRemoveBreak={handleRemoveBreak}
        onStartCopy={(key) => setCopySource(key)}
        onCancelCopy={() => setCopySource(null)}
        onCopyToAll={handleCopyToAll}
        onCopyToDay={handleCopyToDay}
        onTimeChange={handleTimeChange}
      />

      {/* Blocked specific dates */}
      <BlockedDates
        dates={blockedDates}
        onChange={setBlockedDates}
        onToast={showToast}
      />

      {/* Block holidays */}
      <div className="rounded-2xl border border-border bg-card px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CalendarOff size={16} className="text-accent" />
          <div>
            <p className="text-sm font-semibold">Bloquear feriados nacionais</p>
            <p className="text-[11px] text-muted-foreground">
              Aplicado automaticamente
            </p>
          </div>
        </div>
        <Switch checked={blockHolidays} onCheckedChange={setBlockHolidays} />
      </div>

      {/* Info */}
      <div className="flex items-start gap-2.5 rounded-xl bg-primary/5 border border-primary/10 px-4 py-3">
        <Info size={18} className="text-primary mt-0.5 shrink-0" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          Alterações refletem imediatamente na agenda de agendamento. Intervalos
          e bloqueios impedem novos agendamentos nesses períodos.
        </p>
      </div>

      {/* Save */}
      <Button
        onClick={handleSave}
        size="lg"
        className="w-full rounded-2xl h-12 text-base font-semibold shadow-md"
      >
        <Save size={16} />
        Salvar Horários
      </Button>

      {/* Toast */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}