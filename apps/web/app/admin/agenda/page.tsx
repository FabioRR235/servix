"use client";

import React, { useMemo, useState } from "react";
import { TrendingUp } from "lucide-react";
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

import { horariosMock } from "@/mocks/horarios/horarios";
import { useAppointmentSummaries } from "@/hooks/useAppointments";
import type { AppointmentStatus, DayConfig } from "@/types";
import { getAppointmentStatusLabel } from "@/utils/domain-labels";

const TRACKING_DAYS = 14;
const PIXELS_PER_MINUTE = 2.5;
const DAY_KEYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"] as const;
const WEEK_LABELS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sab", "Dom"];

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

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function isSameDay(dateStr: string, target: Date) {
  const date = new Date(dateStr);

  return (
    date.getDate() === target.getDate() &&
    date.getMonth() === target.getMonth() &&
    date.getFullYear() === target.getFullYear()
  );
}

function isToday(dateStr: string) {
  return isSameDay(dateStr, new Date());
}

function isSameWeek(dateStr: string) {
  const date = new Date(dateStr);
  const weekStart = startOfWeek(new Date());
  const weekEnd = endOfWeek(new Date());

  return date >= weekStart && date <= weekEnd;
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

function getScheduleForDate(date: Date): DayConfig {
  return horariosMock[DAY_KEYS[date.getDay()]];
}

function isCancelledStatus(status: AppointmentStatus) {
  return status === "CANCELLED" || status === "NO_SHOW";
}

function getAppointmentTone(status: AppointmentStatus) {
  if (status === "COMPLETED") {
    return "bg-emerald-500/15 border-emerald-600 text-emerald-950";
  }

  if (isCancelledStatus(status)) {
    return "bg-red-500/15 border-red-600 text-red-950";
  }

  return "bg-primary/15 border-primary text-foreground";
}

export default function AgendaPage() {
  const [activeTab, setActiveTab] = useState<"details" | "tracking">(
    "tracking",
  );

  

  const { data: appointments = [] } = useAppointmentSummaries();
  console.log("agendamentos", appointments);

  const stats = useMemo(() => {
    const hoje = appointments.filter(
      (a) => isToday(a.startsAt) && !isCancelledStatus(a.status),
    );

    const semana = appointments.filter(
      (a) => isSameWeek(a.startsAt) && !isCancelledStatus(a.status),
    );

    const mesmoMes = appointments.filter((a) => {
      const date = new Date(a.startsAt);
      const now = new Date();

      return (
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    });

    return {
      hoje: hoje.length,
      semana: semana.length,
      mes: mesmoMes.length,
    };
  }, [appointments]);

  const todayAppointments = useMemo(() => {
    return appointments
      .filter((a) => isToday(a.startsAt) && !isCancelledStatus(a.status))
      .sort(
        (a, b) =>
          new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
      );
  }, [appointments]);

  console.log("Hoje:", new Date());
  console.log("todayAppointments:", todayAppointments);

  

  const weeklyChart = useMemo(() => {
    const weekStart = startOfWeek(new Date());

    return WEEK_LABELS.map((day, index) => {
      const date = addDays(weekStart, index);
      const isCurrentDay = isSameDay(date.toISOString(), new Date());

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

  const trackingDays = useMemo(() => {
    const today = startOfDay(new Date());

    return Array.from({ length: TRACKING_DAYS }, (_, offset) => {
      const date = addDays(today, offset);

      return {
        date,
        schedule: getScheduleForDate(date),
        appointments: appointments.filter(
          (a) => isSameDay(a.startsAt, date) && !isCancelledStatus(a.status),
        ),
      };
    });
  }, [appointments]);

  const timeline = useMemo(() => {
    const activeSchedules = trackingDays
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
  }, [trackingDays]);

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

      <div className="rounded-2xl border p-4">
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

      <div className="rounded-2xl border">
        <div className="flex border-b">
          <button
            type="button"
            onClick={() => setActiveTab("details")}
            className={`flex-1 cursor-pointer border-r border-gray-300 py-3 text-sm font-medium transition-colors sm:text-base ${
              activeTab === "details" ? "border-b-2 border-b-primary" : ""
            }`}
          >
            Detalhes
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("tracking")}
            className={`flex-1 cursor-pointer border-l border-gray-300 py-3 text-sm font-medium transition-colors sm:text-base ${
              activeTab === "tracking" ? "border-b-2 border-b-primary" : ""
            }`}
          >
            Tracking
          </button>
        </div>

        {activeTab === "tracking" && (
          <div className="overflow-x-auto">
            <div
              className="grid min-w-[980px] lg:min-w-[1800px] xl:min-w-[2320px]"
              style={{
                gridTemplateColumns: `72px repeat(${TRACKING_DAYS}, minmax(150px, 1fr))`,
              }}
            >
              <div className="sticky left-0 z-20 border-b border-r bg-background" />

              {trackingDays.map(({ date, schedule }) => {
                const isCurrentDay = isSameDay(date.toISOString(), new Date());
                const closed = !schedule.active || schedule.blocked;

                return (
                  <div
                    key={date.toISOString()}
                    className={`border-b border-r p-2 text-center ${
                      isCurrentDay ? "bg-primary/10 text-primary" : ""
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
                className="sticky left-0 z-10 mt-5 border-r bg-background"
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

              {trackingDays.map(
                ({ date, schedule, appointments: dayAppointments }) => {
                  const closed = !schedule.active || schedule.blocked;

                  return (
                    <div
                      key={`timeline-${date.toISOString()}`}
                      className={`relative mt-5 border-r bg-background ${
                        closed ? "bg-muted-foreground" : ""
                      }`}
                      style={{ height: timeline.height }}
                    >
                      {timeline.hours.map((minutes) => (
                        <div
                          key={minutes}
                          className="absolute left-0 right-0 z-0 border-t border-dashed border-muted"
                          style={{
                            top: (minutes - timeline.start) * PIXELS_PER_MINUTE,
                          }}
                        />
                      ))}

                      {closed && (
                        <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm font-medium text-white sm:text-base">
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
                              className="absolute left-1 right-1 rounded-md border border-dashed border-amber-500/50 bg-amber-500/10 px-2 py-1 text-center text-sm text-amber-800 sm:text-base"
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
                        const start = timeToMinutes(
                          new Date(apt.startsAt).toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          }),
                        );

                        const endTime = new Date(apt.endsAt).toLocaleTimeString(
                          "pt-BR",
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          },
                        );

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

        {activeTab === "details" && (
          <div className="space-y-3 p-4">
            {todayAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum agendamento hoje
              </p>
            ) : (
              todayAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium">{apt.clientName}</p>
                    <p className="text-xs text-muted-foreground">
                      {apt.serviceNames.join(", ")}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-sm">
                      {new Date(apt.startsAt).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      -{" "}
                      {new Date(apt.endsAt).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>

                    <p className="text-xs">
                      {getAppointmentStatusLabel(apt.status)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}