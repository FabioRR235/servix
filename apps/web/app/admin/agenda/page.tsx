"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  TrendingUp,
} from "lucide-react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from "recharts";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { DEFAULT_CONFIG } from "@/components/horarios/contants";
import { APPOINTMENT_STATUS_OPTIONS } from "@/constants/options/appointment-options";
import { useAppointmentSummaries } from "@/hooks/useAppointments";
import { mapUiStatusToApi } from "@/services/appointments.service";
import type {
  AppointmentStatus,
  AppointmentSummary,
  DayConfig,
  WeekConfig,
} from "@/types";
import { getAppointmentStatusLabel } from "@/utils/domain-labels";

type AgendaView = "list" | "tracking" | "calendar";
type AgendaPeriod = "today" | "week" | "month";

const PIXELS_PER_MINUTE = 2.5;
const DAY_KEYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"] as const;
const WEEK_LABELS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

function startOfWeek(date: Date) {
  const start = startOfDay(date);
  const day = start.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diff);
  return start;
}

function endOfWeek(date: Date) {
  const end = endOfDay(startOfWeek(date));
  end.setDate(end.getDate() + 6);
  return end;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function isSameDayDate(a: Date, b: Date) {
  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  );
}

function isSameDay(dateStr: string, target: Date) {
  return isSameDayDate(new Date(dateStr), target);
}

function isToday(dateStr: string) {
  return isSameDay(dateStr, new Date());
}

function isSameWeek(dateStr: string, reference: Date = new Date()) {
  const date = new Date(dateStr);
  const weekStart = startOfWeek(reference);
  const weekEnd = endOfWeek(reference);
  return date >= weekStart && date <= weekEnd;
}

function isSameMonth(dateStr: string, reference: Date = new Date()) {
  const date = new Date(dateStr);
  return (
    date.getMonth() === reference.getMonth() &&
    date.getFullYear() === reference.getFullYear()
  );
}

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60)
    .toString()
    .padStart(2, "0");
  const minutes = (totalMinutes % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getScheduleForDate(date: Date, weekConfig: WeekConfig): DayConfig {
  return weekConfig[DAY_KEYS[date.getDay()]];
}

function isCancelledStatus(status: AppointmentStatus) {
  return status === "CANCELLED" || status === "NO_SHOW";
}

function getAppointmentTone(status: AppointmentStatus) {
  if (status === "COMPLETED") {
    return "bg-emerald-500/15 border-emerald-600 text-emerald-950 dark:text-emerald-200";
  }

  if (status === "CANCELLED") {
    return "bg-red-500/15 border-red-600 text-red-950 dark:text-red-200";
  }

  if (status === "NO_SHOW") {
    return "bg-orange-500/15 border-orange-600 text-orange-950 dark:text-orange-200";
  }

  return "bg-primary/15 border-primary text-foreground";
}

function getPeriodLabel(period: AgendaPeriod, referenceDate: Date) {
  if (period === "today") {
    return referenceDate.toLocaleDateString("pt-BR", {
      weekday: "short",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  if (period === "week") {
    const start = startOfWeek(referenceDate);
    const end = endOfWeek(referenceDate);
    const startText = start.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
    });
    const endText = end.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    return `${startText} – ${endText}`;
  }

  return referenceDate.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

function shiftReferenceDate(
  referenceDate: Date,
  period: AgendaPeriod,
  direction: -1 | 1,
) {
  if (period === "today") {
    return addDays(referenceDate, direction);
  }
  if (period === "week") {
    return addDays(referenceDate, direction * 7);
  }
  return new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + direction,
    1,
  );
}

export default function AgendaPage() {
  const [activeView, setActiveView] = useState<AgendaView>("list");
  const [period, setPeriod] = useState<AgendaPeriod>("today");
  const [referenceDate, setReferenceDate] = useState<Date>(() =>
    startOfDay(new Date()),
  );
  const [weekConfig, setWeekConfig] = useState<WeekConfig>(DEFAULT_CONFIG);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    async function loadSchedule() {
      try {
        const res = await fetch("/api/admin/schedules", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          schedules: Array<{
            dayOfWeek: number;
            isOpen: boolean;
            startTime: string;
            endTime: string;
          }>;
          breaks: Array<{
            id: string;
            dayOfWeek: number;
            startTime: string;
            endTime: string;
          }>;
        };
        if (data.schedules.length === 0) return;
        setWeekConfig((prev) => {
          const next: WeekConfig = { ...prev };
          for (const s of data.schedules) {
            const key = DAY_KEYS[s.dayOfWeek];
            if (!key) continue;
            next[key] = {
              active: s.isOpen,
              blocked: false,
              open: s.startTime,
              close: s.endTime,
              breaks: data.breaks
                .filter((b) => b.dayOfWeek === s.dayOfWeek)
                .map((b) => ({
                  id: b.id,
                  start: b.startTime,
                  end: b.endTime,
                  label: "Pausa",
                })),
            };
          }
          return next;
        });
      } catch {
        // Fallback to DEFAULT_CONFIG
      }
    }
    void loadSchedule();
  }, []);

  const { data: appointments = [] } = useAppointmentSummaries();

  const stats = useMemo(() => {
    const hoje = appointments.filter(
      (a) => isToday(a.startsAt) && !isCancelledStatus(a.status),
    );

    const semana = appointments.filter(
      (a) => isSameWeek(a.startsAt) && !isCancelledStatus(a.status),
    );

    const mesmoMes = appointments.filter(
      (a) => isSameMonth(a.startsAt) && !isCancelledStatus(a.status),
    );

    return {
      hoje: hoje.length,
      semana: semana.length,
      mes: mesmoMes.length,
    };
  }, [appointments]);

  const weeklyChart = useMemo(() => {
    const weekStart = startOfWeek(new Date());

    return WEEK_LABELS.map((day, index) => {
      const date = addDays(weekStart, index);
      const isCurrentDay = isSameDayDate(date, new Date());

      const agendamentosDoDia = appointments.filter(
        (a) => isSameDay(a.startsAt, date) && !isCancelledStatus(a.status),
      );

      return {
        date: date.toISOString(),
        day,
        dayLabel: day,
        agendamentos: agendamentosDoDia.length,
        isToday: isCurrentDay,
      };
    });
  }, [appointments]);

  const periodAppointments = useMemo(() => {
    return appointments
      .filter((a) => {
        if (period === "today") return isSameDay(a.startsAt, referenceDate);
        if (period === "week") return isSameWeek(a.startsAt, referenceDate);
        return isSameMonth(a.startsAt, referenceDate);
      })
      .sort(
        (a, b) =>
          new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
      );
  }, [appointments, period, referenceDate]);

  const groupedListAppointments = useMemo(() => {
    const groups = new Map<
      string,
      { date: Date; label: string; items: AppointmentSummary[] }
    >();

    for (const apt of periodAppointments) {
      const date = startOfDay(new Date(apt.startsAt));
      const key = date.toISOString().slice(0, 10);
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(apt);
      } else {
        groups.set(key, {
          date,
          label: date.toLocaleDateString("pt-BR", {
            weekday: "short",
            day: "2-digit",
            month: "long",
          }),
          items: [apt],
        });
      }
    }

    return Array.from(groups.values());
  }, [periodAppointments]);

  const periodDays = useMemo(() => {
    let start: Date;
    let count: number;

    if (period === "today") {
      start = startOfDay(referenceDate);
      count = 1;
    } else if (period === "week") {
      start = startOfWeek(referenceDate);
      count = 7;
    } else {
      start = startOfMonth(referenceDate);
      count = endOfMonth(referenceDate).getDate();
    }

    return Array.from({ length: count }, (_, offset) => {
      const date = addDays(start, offset);
      return {
        date,
        schedule: getScheduleForDate(date, weekConfig),
        appointments: appointments
          .filter(
            (a) => isSameDay(a.startsAt, date) && !isCancelledStatus(a.status),
          )
          .sort(
            (a, b) =>
              new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
          ),
      };
    });
  }, [appointments, period, referenceDate, weekConfig]);

  const calendarMonthCells = useMemo(() => {
    const monthStart = startOfMonth(referenceDate);
    const monthEnd = endOfMonth(referenceDate);
    const gridStart = startOfWeek(monthStart);
    const gridEnd = endOfWeek(monthEnd);

    const cells: {
      date: Date;
      inCurrentMonth: boolean;
      appointments: AppointmentSummary[];
    }[] = [];

    let cursor = gridStart;
    while (cursor <= gridEnd) {
      const cellDate = new Date(cursor);
      cells.push({
        date: cellDate,
        inCurrentMonth: cellDate.getMonth() === referenceDate.getMonth(),
        appointments: appointments
          .filter(
            (a) =>
              isSameDay(a.startsAt, cellDate) && !isCancelledStatus(a.status),
          )
          .sort(
            (a, b) =>
              new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
          ),
      });
      cursor = addDays(cursor, 1);
    }

    return cells;
  }, [appointments, referenceDate]);

  const timeline = useMemo(() => {
    const activeSchedules = periodDays
      .map((day) => day.schedule)
      .filter((schedule) => schedule.active && !schedule.blocked);

    const open = activeSchedules.length
      ? Math.min(
        ...activeSchedules.map((schedule) => timeToMinutes(schedule.open)),
      )
      : 8 * 60;

    const close = activeSchedules.length
      ? Math.max(
        ...activeSchedules.map((schedule) => timeToMinutes(schedule.close)),
      )
      : 18 * 60;

    const start = Math.floor(open / 60) * 60;
    const end = Math.ceil(close / 60) * 60;

    return {
      start,
      end,
      height: (end - start) * PIXELS_PER_MINUTE,
      hours: Array.from(
        { length: Math.floor((end - start) / 60) + 1 },
        (_, index) => start + index * 60,
      ),
    };
  }, [periodDays]);

  function handleSelectPeriod(nextPeriod: AgendaPeriod) {
    setPeriod(nextPeriod);
    if (nextPeriod === "today") {
      setReferenceDate(startOfDay(new Date()));
    }
  }

  async function handleStatusChange(
    appointmentId: string,
    nextStatus: AppointmentStatus,
  ) {
    try {
      setUpdatingId(appointmentId);
      const res = await fetch(`/api/admin/appointments/${appointmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: mapUiStatusToApi(nextStatus) }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(err?.error ?? "Erro ao atualizar status do agendamento.");
        return;
      }

      toast.success(`Status atualizado para ${getAppointmentStatusLabel(nextStatus)}.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["appointment-summaries"] }),
        queryClient.invalidateQueries({ queryKey: ["appointments"] }),
        queryClient.invalidateQueries({ queryKey: ["financial-transactions"] }),
      ]);
    } catch {
      toast.error("Erro de conexão ao atualizar status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Visão geral dos atendimentos
        </p>
      </div>

      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-primary/10 p-3 text-center text-primary">
          <p className="text-2xl font-bold">{stats.hoje}</p>
          <p className="text-[11px] text-muted-foreground sm:text-xs">Hoje</p>
        </div>

        <div className="rounded-xl bg-secondary/20 p-3 text-center">
          <p className="text-2xl font-bold">{stats.semana}</p>
          <p className="text-[11px] text-muted-foreground sm:text-xs">
            Semana
          </p>
        </div>

        <div className="rounded-xl bg-secondary/20 p-3 text-center">
          <p className="text-2xl font-bold">{stats.mes}</p>
          <p className="text-[11px] text-muted-foreground sm:text-xs">Mês</p>
        </div>
      </section>

      <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground">
        <div className="mb-2 flex justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">Agendamentos da Semana</h3>
            <p className="text-xs text-muted-foreground">
              Segunda a domingo da semana atual
            </p>
          </div>

          <TrendingUp className="shrink-0" size={16} />
        </div>

        <div className="h-40 sm:h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={weeklyChart}
              margin={{ top: 8, right: 4, left: 4, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="dayLabel"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12 }}
              />
              <YAxis hide allowDecimals={false} />
              <Tooltip
                labelFormatter={(_, payload) => {
                  const item = payload?.[0]?.payload;
                  return item?.isToday ? `${item.day} - Hoje` : item?.day;
                }}
              />
              <Bar dataKey="agendamentos" radius={[6, 6, 0, 0]}>
                {weeklyChart.map((entry) => (
                  <Cell
                    key={entry.date}
                    fill={entry.isToday ? "var(--secondary)" : "var(--primary)"}
                  />
                ))}

                <LabelList
                  dataKey="isToday"
                  position="center"
                  content={({ x, y, width, height, value }) => {
                    if (!value) return null;

                    const posX = Number(x);
                    const posY = Number(y);
                    const w = Number(width);
                    const h = Number(height);

                    if (w < 34 || h < 24) return null;

                    return (
                      <text
                        x={posX + w / 2}
                        y={posY + h / 2}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="var(--primary-foreground)"
                        fontSize={12}
                        fontWeight={700}
                      >
                        Hoje
                      </text>
                    );
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card text-card-foreground">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => setActiveView("list")}
              className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors sm:flex-initial ${activeView === "list"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <List className="size-4" />
              Lista
            </button>

            <button
              type="button"
              onClick={() => setActiveView("tracking")}
              className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors sm:flex-initial ${activeView === "tracking"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <Clock className="size-4" />
              Tracking
            </button>

            <button
              type="button"
              onClick={() => setActiveView("calendar")}
              className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors sm:flex-initial ${activeView === "calendar"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <CalendarDays className="size-4" />
              Calendário
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Período anterior"
                onClick={() =>
                  setReferenceDate((prev) =>
                    shiftReferenceDate(prev, period, -1),
                  )
                }
                className="cursor-pointer"
              >
                <ChevronLeft className="size-4" />
              </Button>

              <span className="min-w-36 px-2 text-center text-xs font-medium capitalize text-muted-foreground sm:text-sm">
                {getPeriodLabel(period, referenceDate)}
              </span>

              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Próximo período"
                onClick={() =>
                  setReferenceDate((prev) =>
                    shiftReferenceDate(prev, period, 1),
                  )
                }
                className="cursor-pointer"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>

            <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1">
              {(
                [
                  { id: "today", label: "Hoje" },
                  { id: "week", label: "Semana" },
                  { id: "month", label: "Mês" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPeriod(item.id)}
                  className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-medium transition-colors sm:text-sm ${period === item.id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {activeView === "list" && (
          <div className="space-y-4 p-4">
            {periodAppointments.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nenhum agendamento para o período selecionado.
              </p>
            ) : period === "today" ? (
              <div className="space-y-3">
                {periodAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className={`flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${getAppointmentTone(
                      apt.status,
                    )}`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{apt.clientName}</p>
                        <StatusBadge type="agendamento" status={apt.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {apt.serviceNames.join(", ")}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:items-end">
                      <div className="text-left sm:text-right">
                        <p className="text-sm font-medium">
                          {formatTime(apt.startsAt)} - {formatTime(apt.endsAt)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {apt.durationMinutes} min
                        </p>
                      </div>

                      <Select
                        value={apt.status}
                        disabled={updatingId === apt.id}
                        onValueChange={(value) =>
                          void handleStatusChange(
                            apt.id,
                            value as AppointmentStatus,
                          )
                        }
                      >
                        <SelectTrigger className="h-8 w-36 bg-background text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {APPOINTMENT_STATUS_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              groupedListAppointments.map((group) => (
                <div key={group.date.toISOString()} className="space-y-2">
                  <div className="flex items-center justify-between border-b border-border pb-1">
                    <h4 className="text-sm font-semibold capitalize">
                      {group.label}
                    </h4>
                    <span className="text-xs text-muted-foreground">
                      {group.items.length}{" "}
                      {group.items.length === 1 ? "agendamento" : "agendamentos"}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {group.items.map((apt) => (
                      <div
                        key={apt.id}
                        className={`flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${getAppointmentTone(
                          apt.status,
                        )}`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium">{apt.clientName}</p>
                            <StatusBadge type="agendamento" status={apt.status} />
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {apt.serviceNames.join(", ")}
                          </p>
                        </div>

                        <div className="flex flex-col gap-2 sm:items-end">
                          <div className="text-left sm:text-right">
                            <p className="text-sm font-medium">
                              {formatTime(apt.startsAt)} - {formatTime(apt.endsAt)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {apt.durationMinutes} min
                            </p>
                          </div>

                          <Select
                            value={apt.status}
                            disabled={updatingId === apt.id}
                            onValueChange={(value) =>
                              void handleStatusChange(
                                apt.id,
                                value as AppointmentStatus,
                              )
                            }
                          >
                            <SelectTrigger className="h-8 w-36 bg-background text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {APPOINTMENT_STATUS_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeView === "tracking" && (
          <div className="overflow-x-auto">
            <div
              className="grid"
              style={{
                minWidth:
                  periodDays.length === 1
                    ? "100%"
                    : `${72 + periodDays.length * 160}px`,
                gridTemplateColumns:
                  periodDays.length === 1
                    ? "72px minmax(260px, 1fr)"
                    : `72px repeat(${periodDays.length}, minmax(150px, 1fr))`,
              }}
            >
              <div className="sticky left-0 z-20 border-b border-r border-border bg-card" />

              {periodDays.map(({ date, schedule }) => {
                const isCurrentDay = isSameDayDate(date, new Date());
                const closed = !schedule.active || schedule.blocked;

                return (
                  <div
                    key={date.toISOString()}
                    className={`border-b border-r border-border p-2 text-center ${isCurrentDay ? "bg-primary/10 text-primary" : ""
                      } ${closed ? "bg-muted/50 text-muted-foreground" : ""}`}
                  >
                    <p className="text-[11px] font-medium sm:text-xs">
                      {date.toLocaleDateString("pt-BR", { weekday: "short" })}
                    </p>

                    <p className="text-lg font-semibold leading-tight">
                      {date.getDate()}
                    </p>

                    <p className="text-[10px] text-muted-foreground sm:text-[11px]">
                      {isCurrentDay
                        ? "Hoje"
                        : date.toLocaleDateString("pt-BR", { month: "short" })}
                    </p>
                  </div>
                );
              })}

              <div
                className="sticky left-0 z-10 mt-5 border-r border-border bg-card"
                style={{ height: timeline.height }}
              >
                {timeline.hours.map((minutes) => (
                  <div
                    key={minutes}
                    className="absolute right-2 -translate-y-1/2 text-sm text-muted-foreground sm:text-base"
                    style={{
                      top: (minutes - timeline.start) * PIXELS_PER_MINUTE,
                    }}
                  >
                    {minutesToTime(minutes)}
                  </div>
                ))}
              </div>

              {periodDays.map(
                ({ date, schedule, appointments: dayAppointments }) => {
                  const closed = !schedule.active || schedule.blocked;

                  return (
                    <div
                      key={`timeline-${date.toISOString()}`}
                      className={`relative mt-5 border-r border-border bg-card ${closed ? "bg-muted/60" : ""
                        }`}
                      style={{ height: timeline.height }}
                    >
                      {timeline.hours.map((minutes) => (
                        <div
                          key={minutes}
                          className="absolute left-0 right-0 z-0 border-t border-dashed border-border"
                          style={{
                            top: (minutes - timeline.start) * PIXELS_PER_MINUTE,
                          }}
                        />
                      ))}

                      {closed && (
                        <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm font-medium text-muted-foreground sm:text-base">
                          Fechado
                        </div>
                      )}

                      {!closed &&
                        schedule.breaks.map((pause) => {
                          const pauseStart = timeToMinutes(pause.start);
                          const pauseEnd = timeToMinutes(pause.end);

                          return (
                            <div
                              key={pause.id}
                              className="absolute left-1 right-1 rounded-md border border-dashed border-amber-500/50 bg-amber-500/10 px-2 py-1 text-center text-sm text-amber-800 dark:text-amber-200 sm:text-base"
                              style={{
                                top:
                                  (pauseStart - timeline.start) *
                                  PIXELS_PER_MINUTE,
                                height: Math.max(
                                  (pauseEnd - pauseStart) * PIXELS_PER_MINUTE,
                                  24,
                                ),
                              }}
                            >
                              {pause.label}
                            </div>
                          );
                        })}

                      {dayAppointments.map((apt) => {
                        const start = timeToMinutes(formatTime(apt.startsAt));
                        const endTime = formatTime(apt.endsAt);
                        const startTime = minutesToTime(start);
                        const height = Math.max(
                          apt.durationMinutes * PIXELS_PER_MINUTE,
                          44,
                        );

                        return (
                          <div
                            key={apt.id}
                            className={`absolute left-1 right-1 z-20 overflow-hidden rounded-lg border p-2 text-[11px] shadow-sm ${getAppointmentTone(
                              apt.status,
                            )}`}
                            style={{
                              top: (start - timeline.start) * PIXELS_PER_MINUTE,
                              height,
                            }}
                          >
                            <p className="font-semibold leading-tight">
                              {startTime} - {endTime}
                            </p>

                            <p className="truncate font-medium">
                              {apt.clientName}
                            </p>

                            <p className="truncate text-muted-foreground">
                              {apt.serviceNames.join(", ")}
                            </p>

                            <p className="mt-1 text-[10px] font-medium">
                              {getAppointmentStatusLabel(apt.status)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  );
                },
              )}
            </div>
          </div>
        )}

        {activeView === "calendar" && (
          <div className="p-4">
            {period === "month" && (
              <div className="space-y-2">
                <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted-foreground">
                  {WEEK_LABELS.map((label) => (
                    <div key={label} className="py-1.5">
                      {label}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {calendarMonthCells.map((cell) => {
                    const isCurrentDay = isSameDayDate(cell.date, new Date());
                    const visibleItems = cell.appointments.slice(0, 3);
                    const remainingCount =
                      cell.appointments.length - visibleItems.length;

                    return (
                      <button
                        key={cell.date.toISOString()}
                        type="button"
                        onClick={() => {
                          setReferenceDate(startOfDay(cell.date));
                          setPeriod("today");
                        }}
                        className={`flex min-h-24 cursor-pointer flex-col rounded-xl border p-2 text-left transition-colors hover:border-primary ${cell.inCurrentMonth
                            ? "border-border bg-background/60"
                            : "border-border/50 bg-muted/30 opacity-50"
                          } ${isCurrentDay ? "ring-2 ring-primary/50" : ""}`}
                      >
                        <div className="mb-1 flex items-center justify-between">
                          <span
                            className={`inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold ${isCurrentDay
                                ? "bg-primary text-primary-foreground"
                                : ""
                              }`}
                          >
                            {cell.date.getDate()}
                          </span>
                          {cell.appointments.length > 0 && (
                            <span className="text-[10px] font-medium text-muted-foreground">
                              {cell.appointments.length}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1">
                          {visibleItems.map((apt) => (
                            <div
                              key={apt.id}
                              className="truncate rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-foreground"
                            >
                              {formatTime(apt.startsAt)} {apt.clientName}
                            </div>
                          ))}
                          {remainingCount > 0 && (
                            <p className="text-[10px] font-medium text-primary">
                              +{remainingCount} mais
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {period === "week" && (
              <div className="grid gap-3 md:grid-cols-7">
                {periodDays.map(({ date, appointments: dayAppointments }) => {
                  const isCurrentDay = isSameDayDate(date, new Date());

                  return (
                    <div
                      key={date.toISOString()}
                      className={`flex min-h-48 flex-col rounded-xl border p-3 ${isCurrentDay
                          ? "border-primary bg-primary/5"
                          : "border-border bg-background/50"
                        }`}
                    >
                      <div className="mb-2 border-b border-border pb-2 text-center">
                        <p className="text-xs font-medium capitalize text-muted-foreground">
                          {date.toLocaleDateString("pt-BR", {
                            weekday: "short",
                          })}
                        </p>
                        <p
                          className={`text-lg font-bold ${isCurrentDay ? "text-primary" : ""
                            }`}
                        >
                          {date.getDate()}
                        </p>
                      </div>

                      {dayAppointments.length === 0 ? (
                        <p className="my-auto text-center text-xs text-muted-foreground">
                          Livre
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {dayAppointments.map((apt) => (
                            <div
                              key={apt.id}
                              className={`rounded-lg border p-2 text-xs ${getAppointmentTone(
                                apt.status,
                              )}`}
                            >
                              <p className="font-semibold">
                                {formatTime(apt.startsAt)}
                              </p>
                              <p className="truncate font-medium">
                                {apt.clientName}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {apt.serviceNames.join(", ")}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {period === "today" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h4 className="text-sm font-semibold capitalize">
                    {referenceDate.toLocaleDateString("pt-BR", {
                      weekday: "long",
                      day: "2-digit",
                      month: "long",
                    })}
                  </h4>
                  <span className="text-xs text-muted-foreground">
                    {periodAppointments.length}{" "}
                    {periodAppointments.length === 1
                      ? "agendamento"
                      : "agendamentos"}
                  </span>
                </div>

                {periodAppointments.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Nenhum agendamento neste dia.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {periodAppointments.map((apt) => (
                      <div
                        key={apt.id}
                        className={`rounded-xl border p-3 ${getAppointmentTone(
                          apt.status,
                        )}`}
                      >
                        <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                          <span>
                            {formatTime(apt.startsAt)} -{" "}
                            {formatTime(apt.endsAt)}
                          </span>
                          <span>{apt.durationMinutes} min</span>
                        </div>
                        <p className="font-semibold">{apt.clientName}</p>
                        <p className="text-xs text-muted-foreground">
                          {apt.serviceNames.join(", ")}
                        </p>
                        <p className="mt-2 text-[11px] font-medium">
                          {getAppointmentStatusLabel(apt.status)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
