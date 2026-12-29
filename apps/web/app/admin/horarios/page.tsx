"use client";

import { useState, useCallback, useEffect } from "react";
import { CalendarOff, Info, RotateCcw, Save } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

import { InfoRapidas } from "@/components/horarios/Inforapidas";
import { IntervalSelector } from "@/components/horarios/Intervalselector";
import { DayList } from "@/components/horarios/DayList";
import { BlockedDates } from "@/components/horarios/BlockedDates";
import {
  ConflictResolutionModal,
  type ConflictResolution,
} from "@/components/horarios/ConflictResolutionModal";
import type { AffectedAppointment } from "@/lib/schedule-conflicts";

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
const DAY_NUM_TO_KEY = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"] as const;

export default function HorariosPage() {
  // ── State ──────────────────────────────────────────────────────────────────
  const [config, setConfig] = useState<WeekConfig>(DEFAULT_CONFIG);
  const [expanded, setExpanded] = useState<string | null>("seg");
  const [intervalMins, setIntervalMins] = useState(30);
  const [blockHolidays, setBlockHolidays] = useState(true);
  const [copySource, setCopySource] = useState<string | null>(null);
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const [saving, setSaving] = useState(false);
  const [conflicts, setConflicts] = useState<AffectedAppointment[]>([]);
  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    async function loadSchedules() {
      try {
        const res = await fetch("/api/admin/schedules", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          schedules: Array<{
            dayOfWeek: number;
            isOpen: boolean;
            startTime: string;
            endTime: string;
            slotIntervalMinutes: number;
          }>;
          breaks: Array<{
            id: string;
            dayOfWeek: number;
            startTime: string;
            endTime: string;
          }>;
          blockedDates: Array<{ id: string; date: string; reason?: string | null }>;
        };

        if (data.schedules.length > 0) {
          setIntervalMins(data.schedules[0].slotIntervalMinutes || 30);
          setConfig((prev) => {
            const next: WeekConfig = { ...prev };
            for (const s of data.schedules) {
              const key = DAY_NUM_TO_KEY[s.dayOfWeek];
              if (!key) continue;
              const dayBreaks: Break[] = data.breaks
                .filter((b) => b.dayOfWeek === s.dayOfWeek)
                .map((b) => ({
                  id: b.id,
                  start: b.startTime,
                  end: b.endTime,
                  label: "Pausa",
                }));
              next[key] = {
                active: s.isOpen,
                blocked: false,
                open: s.startTime,
                close: s.endTime,
                breaks: dayBreaks,
              };
            }
            return next;
          });
        }

        if (data.blockedDates) {
          setBlockedDates(
            data.blockedDates.map((bd) => ({
              id: bd.id,
              date: bd.date,
              reason: bd.reason ?? "",
            })),
          );
        }

      } catch {
        // Keep defaults on transient error
      }
    }
    void loadSchedules();
  }, []);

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

  const saveSchedules = async (
    resolutions?: ConflictResolution[],
    overrideBlockedDates?: BlockedDate[],
  ) => {
    for (const day of DAYS) {
      const d = config[day.key];
      if (d.active && !d.blocked && !validateTime(d.open, d.close)) {
        showToast(`${day.label}: fechamento deve ser após abertura`, "error");
        return;
      }
    }

    const KEY_TO_DAY_NUM: Record<string, number> = {
      dom: 0,
      seg: 1,
      ter: 2,
      qua: 3,
      qui: 4,
      sex: 5,
      sab: 6,
    };

    const schedulesPayload = DAYS.map((day) => {
      const d = config[day.key];
      return {
        dayOfWeek: KEY_TO_DAY_NUM[day.key],
        isOpen: Boolean(d.active && !d.blocked),
        startTime: d.open,
        endTime: d.close,
        slotIntervalMinutes: intervalMins,
      };
    });

    const breaksPayload = DAYS.flatMap((day) =>
      config[day.key].breaks.map((brk) => ({
        dayOfWeek: KEY_TO_DAY_NUM[day.key],
        startTime: brk.start,
        endTime: brk.end,
      })),
    );

    const blockedDatesPayload = (overrideBlockedDates ?? blockedDates).map((bd) => ({
      date: bd.date,
      reason: bd.reason,
    }));

    try {
      setSaving(true);
      const res = await fetch("/api/admin/schedules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schedules: schedulesPayload,
          breaks: breaksPayload,
          blockedDates: blockedDatesPayload,
          ...(resolutions ? { resolutions } : {}),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        if (res.status === 409 && Array.isArray(err?.conflicts)) {
          setConflicts(err.conflicts);
          setConflictModalOpen(true);
          return;
        }
        showToast(err?.error ?? "Erro ao salvar horários.", "error");
        return;
      }
      setConflictModalOpen(false);
      setConflicts([]);
      showToast("Horários salvos com sucesso!");
    } catch {
      showToast("Erro de conexão ao salvar horários.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => saveSchedules();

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
      <IntervalSelector value={intervalMins} onChange={setIntervalMins} />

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
        onChange={(nextDates) => {
          setBlockedDates(nextDates);
          void saveSchedules(undefined, nextDates);
        }}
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
        disabled={saving}
        size="lg"
        className="w-full rounded-2xl h-12 text-base font-semibold shadow-md"
      >
        <Save size={16} />
        {saving ? "Salvando..." : "Salvar Horários"}
      </Button>

      <ConflictResolutionModal
        open={conflictModalOpen}
        conflicts={conflicts}
        saving={saving}
        onClose={() => setConflictModalOpen(false)}
        onConfirm={(resolutions) => saveSchedules(resolutions)}
      />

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