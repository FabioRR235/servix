"use client";

import { useState } from "react";
import { AlertTriangle, CalendarClock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DatePickerInput } from "@/components/ui/inputs/date-picker-input";
import { TimeInput } from "@/components/ui/inputs/time-input";
import type { AffectedAppointment } from "@/lib/schedule-conflicts";

export type ConflictResolution = {
  appointmentId: string;
  action: "reschedule" | "cancel";
  newStartsAt?: string;
};

interface ConflictResolutionModalProps {
  open: boolean;
  conflicts: AffectedAppointment[];
  saving: boolean;
  onClose: () => void;
  onConfirm: (resolutions: ConflictResolution[]) => void;
}

const REASON_LABELS: Record<AffectedAppointment["reason"], string> = {
  blocked_date: "Data bloqueada",
  closed_day: "Dia fechado",
  outside_hours: "Fora do horário de funcionamento",
  break_overlap: "Conflito com intervalo",
};

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseLocalDate(dateStr: string): Date | undefined {
  if (!dateStr) return undefined;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function ConflictResolutionModal({
  open,
  conflicts,
  saving,
  onClose,
  onConfirm,
}: ConflictResolutionModalProps) {
  const [bulkDate, setBulkDate] = useState<Date | undefined>();
  const [actions, setActions] = useState<
    Record<string, { action: "reschedule" | "cancel"; date: string; time: string }>
  >({});

  if (!open) return null;

  const getEntry = (c: AffectedAppointment) => {
    if (actions[c.id]) return actions[c.id];
    const d = new Date(c.startsAt);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return {
      action: "cancel" as const,
      date: formatLocalDate(d),
      time: `${hh}:${mm}`,
    };
  };

  const applyBulkDate = () => {
    if (!bulkDate) return;
    const bulkDateStr = formatLocalDate(bulkDate);
    const next: typeof actions = {};
    for (const c of conflicts) {
      const current = getEntry(c);
      next[c.id] = {
        action: "reschedule",
        date: bulkDateStr,
        time: current.time || "09:00",
      };
    }
    setActions(next);
  };

  const handleConfirm = () => {
    const resolutions: ConflictResolution[] = conflicts.map((c) => {
      const entry = getEntry(c);
      if (entry.action === "reschedule") {
        const [y, m, d] = entry.date.split("-").map(Number);
        const [hh, mm] = entry.time.split(":").map(Number);
        const localDate = new Date(y, m - 1, d, hh || 0, mm || 0, 0);
        return {
          appointmentId: c.id,
          action: "reschedule",
          newStartsAt: localDate.toISOString(),
        };
      }
      return {
        appointmentId: c.id,
        action: "cancel",
      };
    });
    onConfirm(resolutions);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-start gap-3">
          <AlertTriangle className="size-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-semibold">
              Agendamentos afetados ({conflicts.length})
            </h2>
            <p className="text-sm text-muted-foreground">
              Escolha remarcar ou cancelar cada agendamento antes de salvar as
              alterações de horário.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 p-3">
          <span className="text-xs font-medium text-muted-foreground">
            Escolher novo dia para todos:
          </span>
          <div className="w-44">
            <DatePickerInput
              value={bulkDate}
              onChange={setBulkDate}
              placeholder="Selecione a data"
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={applyBulkDate}
            disabled={!bulkDate}
          >
            Aplicar a todos
          </Button>
        </div>

        <div className="space-y-3">
          {conflicts.map((c) => {
            const entry = getEntry(c);
            return (
              <div
                key={c.id}
                className="rounded-xl border border-border p-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">
                      {c.clientName} — {c.serviceName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(c.startsAt).toLocaleString("pt-BR", {
                        timeZone: "America/Sao_Paulo",
                      })}{" "}
                      · {REASON_LABELS[c.reason]}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        entry.action === "reschedule" ? "default" : "outline"
                      }
                      onClick={() =>
                        setActions((prev) => ({
                          ...prev,
                          [c.id]: { ...entry, action: "reschedule" },
                        }))
                      }
                    >
                      <CalendarClock className="size-3.5 mr-1" />
                      Remarcar
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        entry.action === "cancel" ? "destructive" : "outline"
                      }
                      onClick={() =>
                        setActions((prev) => ({
                          ...prev,
                          [c.id]: { ...entry, action: "cancel" },
                        }))
                      }
                    >
                      <XCircle className="size-3.5 mr-1" />
                      Cancelar
                    </Button>
                  </div>
                </div>

                {entry.action === "reschedule" && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs text-muted-foreground">
                      Novo horário:
                    </span>
                    <div className="w-44">
                      <DatePickerInput
                        value={parseLocalDate(entry.date)}
                        onChange={(d) => {
                          if (!d) return;
                          setActions((prev) => ({
                            ...prev,
                            [c.id]: {
                              ...entry,
                              action: "reschedule",
                              date: formatLocalDate(d),
                            },
                          }));
                        }}
                        placeholder="Selecione a data"
                      />
                    </div>
                    <TimeInput
                      value={entry.time}
                      onChange={(val) =>
                        setActions((prev) => ({
                          ...prev,
                          [c.id]: {
                            ...entry,
                            action: "reschedule",
                            time: val,
                          },
                        }))
                      }
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={saving}
          >
            Voltar
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={saving}>
            {saving ? "Salvando..." : "Confirmar e salvar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
