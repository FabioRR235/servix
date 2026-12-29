"use client";

import { CalendarDays, Clock3 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type {
  AppointmentSummary,
  AppointmentStatus,
  PaymentStatus,
  PaymentMethod,
} from "@/types";
import { APPOINTMENT_STATUS_OPTIONS } from "@/constants/options/appointment-options";
import { PAYMENT_STATUS_OPTIONS } from "@/constants/options/payment-status-options";
import { PAYMENT_METHOD_OPTIONS } from "@/constants/options/payment-method-options";
import { PaymentStatusBadge } from "./paymentStatusBadge";
import { cn } from "@/lib/utils";

type Props = {
  appointment: AppointmentSummary;

  disabledFinancial?: boolean;

  disabledPaymentMethod?: boolean;

  onChangeAttendanceStatus?: (id: string, status: AppointmentStatus) => void;

  onChangePaymentStatus?: (id: string, status: PaymentStatus) => void;

  onChangePaymentMethod?: (id: string, method: PaymentMethod) => void;
};

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatHour(date: string) {
  return new Date(date).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name: string) {
  return name
    .trim()
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function AppointmentCashClosingCard({
  appointment,
  onChangeAttendanceStatus,
  onChangePaymentStatus,
  onChangePaymentMethod,
  disabledFinancial = false,
  disabledPaymentMethod = false,
}: Props) {
  const isInvalidAppointment =
    appointment.status === "CANCELLED" || appointment.status === "NO_SHOW";

  const paymentOption = PAYMENT_STATUS_OPTIONS.find(
    (item) => item.value === appointment.paymentStatus,
  );
  return (
    <Card
      className="
    relative
    overflow-hidden
    rounded-3xl
    border
    border-border
    bg-card
    shadow-sm
  "
    >
      <div
        className={cn(
          "absolute left-0 top-0 h-full w-1.5",
          isInvalidAppointment
            ? "bg-red-500"
            : appointment.paymentStatus === "PAID"
              ? "bg-emerald-500"
              : "bg-amber-500",
        )}
      />

      <CardContent className="p-4">
        <div className="flex flex-wrap lg:flex-row flex-col lg:items-end sm:items-center justify-between gap-4 ">
          {/* CLIENTE */}
          <div className="flex  min-w-0 items-center gap-4">
            <div
              className="
            flex
            h-14
            w-14
            shrink-0
            items-center
            justify-center
            rounded-full
            bg-primary/10
            text-lg
            font-bold
            text-primary
          "
            >
              {getInitials(appointment.clientName)}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-base font-semibold">
                  {appointment.clientName}
                </h3>

                {appointment.serviceNames.map((service) => (
                  <Badge
                    key={service}
                    variant="secondary"
                    className="rounded-full"
                  >
                    {service}
                  </Badge>
                ))}
              </div>

              <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock3 className="h-4 w-4" />
                  {formatHour(appointment.startsAt)}
                </div>

                <div className="flex items-center gap-1">
                  <CalendarDays className="h-4 w-4" />
                  {new Date(appointment.startsAt).toLocaleDateString("pt-BR")}
                </div>
              </div>
            </div>
          </div>

          {/* CONTROLES */}
          <div className="flex  gap-2">
            {/* ACTIONS */}
            <div className="flex  lg:flex-row flex-col items-center gap-4">
              {/* STATUS */}
              <div className="space-y-2  ">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Atendimento
                </p>

                <Select
                  value={appointment.status}
                  onValueChange={(value) =>
                    onChangeAttendanceStatus?.(
                      appointment.id,
                      value as AppointmentStatus,
                    )
                  }
                >
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {APPOINTMENT_STATUS_OPTIONS.map((option) => {
                      const Icon = option.icon;

                      return (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />

                            {option.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              {/* PAYMENT STATUS */}
              <div className="space-y-2 ">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Financeiro
                </p>

                <Select
                  disabled={disabledFinancial}
                  value={appointment.paymentStatus}
                  onValueChange={(value) =>
                    onChangePaymentStatus?.(
                      appointment.id,
                      value as PaymentStatus,
                    )
                  }
                >
                  <SelectTrigger
                    className={cn(
                      "h-11 rounded-xl",
                      paymentOption?.selectClass,
                    )}
                  >
                    <SelectValue placeholder="Financeiro" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_STATUS_OPTIONS.map((option) => {
                      const Icon = option.icon;

                      return (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />

                            {option.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              {/* PAYMENT METHOD */}
              <div className="space-y-2 ">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Pagamento
                </p>

                <Select
                  disabled={disabledPaymentMethod}
                  value={appointment.paymentMethod ?? ""}
                  onValueChange={(value) =>
                    onChangePaymentMethod?.(
                      appointment.id,
                      value as PaymentMethod,
                    )
                  }
                >
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue placeholder="Pagamento" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHOD_OPTIONS.map((option) => {
                      const Icon = option.icon;

                      return (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />

                            {option.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* VALOR */}
          <div className="text-start">
            <PaymentStatusBadge
              status={appointment.paymentStatus}
              appointmentStatus={appointment.status}
            />
            <div className="flex items-center lg:justify-start justify-center gap-2 mt-2 ">
              <p className="text-xs text-muted-foreground">Valor: </p>

              <p
                className={cn(
                  "text-2xl font-bold tracking-tight",
                  isInvalidAppointment &&
                    "text-red-600 line-through opacity-75",
                )}
              >
                {formatCurrency(appointment.totalAmount)}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
