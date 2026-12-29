"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { CalendarDays, ChevronDown, Clock3 } from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";

import { cn } from "@/lib/utils";

import type { AppointmentStatus, PaymentMethod, PaymentStatus } from "@/types";

import { PAYMENT_METHOD_OPTIONS } from "@/constants/options/payment-method-options";

type FinancialTransactionCardProps = {
  id: string;

  clientName: string;

  serviceNames: string[];

  amount: number;

  occurredAt: string;

  paymentStatus: PaymentStatus;

  paymentMethod?: PaymentMethod | null;

  appointmentStatus?: AppointmentStatus;

  onMarkAsPaid?: (id: string, method: PaymentMethod) => void;
};

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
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

export function FinancialTransactionCard({
  id,
  clientName,
  serviceNames,
  amount,
  occurredAt,
  paymentStatus,
  paymentMethod,
  appointmentStatus,
  onMarkAsPaid,
}: FinancialTransactionCardProps) {
  const [open, setOpen] = useState(false);
  const [confirmPaymentOpen, setConfirmPaymentOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | "">(
    paymentMethod ?? "",
  );

  const isCancelled =
    appointmentStatus === "CANCELLED" || appointmentStatus === "NO_SHOW";

  const paymentMethodInfo = PAYMENT_METHOD_OPTIONS.find(
    (item) => item.value === paymentMethod,
  );

  const PaymentIcon = paymentMethodInfo?.icon;

  return (
    <Card
      onClick={() => {
        if (!isCancelled) {
          setOpen((prev) => !prev);
        }
      }}
      className={cn(
        "relative overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-shadow",
        !isCancelled && "cursor-pointer hover:shadow-md",
      )}
    >
      <div
        className={cn(
          "absolute left-0 top-0 h-full w-1.5",
          isCancelled
            ? "bg-red-500"
            : paymentStatus === "PAID"
              ? "bg-emerald-500"
              : "bg-amber-500",
        )}
      />

      <CardContent className="p-4">
        {/* HEADER */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* CLIENTE */}
          <div className="flex min-w-0 items-center gap-4">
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
              {getInitials(clientName)}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-base font-semibold">
                  {clientName}
                </h3>

                {serviceNames.map((service) => (
                  <Badge
                    key={service}
                    variant="secondary"
                    className="rounded-full"
                  >
                    {service}
                  </Badge>
                ))}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock3 className="h-4 w-4" />

                  {new Date(occurredAt).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>

                <div className="flex items-center gap-1">
                  <CalendarDays className="h-4 w-4" />

                  {new Date(occurredAt).toLocaleDateString("pt-BR")}
                </div>
              </div>
            </div>
          </div>

          {/* DIREITA */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {!isCancelled && (
                <StatusBadge type="pagamento" status={paymentStatus} />
              )}

              {!isCancelled && appointmentStatus && (
                <StatusBadge type="agendamento" status={appointmentStatus} />
              )}

              {isCancelled && (
                <Badge variant="destructive" className="rounded-full">
                  Cancelado
                </Badge>
              )}
            </div>

            <p
              className={cn(
                "text-2xl font-bold tracking-tight",
                isCancelled && "line-through text-red-600 opacity-75",
              )}
            >
              {formatCurrency(amount)}
            </p>

            {!isCancelled && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen((prev) => !prev);
                }}
                type="button"
                aria-expanded={open}
                aria-label={open ? "Recolher detalhes" : "Expandir detalhes"}
                className="cursor-pointer"
              >
                <ChevronDown
                  className={cn(
                    "h-8 w-8 bg-primary rounded-full p-1 text-white transition-transform duration-200",
                    open && "rotate-180",
                  )}
                />
              </button>
            )}
          </div>
        </div>

        {/* EXPANSÃO */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "overflow-hidden transition-all duration-300",
            open ? "max-h-[300px] pt-4 mt-4 border-t" : "max-h-0",
          )}
        >
          {/* JÁ PAGO */}
          {paymentStatus === "PAID" && (
            <div className="flex items-center justify-center">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Forma de pagamento
                </p>

                <div className="flex justify-center items-center gap-2 mt-1">
                  <p className="mt-1 font-medium">
                    {paymentMethodInfo?.label || "Não informado"}
                  </p>
                  {PaymentIcon && (
                    <PaymentIcon className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PENDENTE */}
          {paymentStatus === "PENDING" && (
            <div className="space-y-4">
              <div className="flex flex-col items-center  gap-4">
                <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                  Forma de pagamento
                </p>

                <Select
                  value={selectedMethod}
                  onValueChange={(value) =>
                    setSelectedMethod(value as PaymentMethod)
                  }
                >
                  <SelectTrigger onClick={(e) => e.stopPropagation()}>
                    <SelectValue placeholder="Selecione" />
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

              <Button
                className="w-full"
                disabled={!selectedMethod}
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmPaymentOpen(true);
                }}
              >
                Marcar como pago
              </Button>

              <Dialog
                open={confirmPaymentOpen}
                onOpenChange={setConfirmPaymentOpen}
              >
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirmar pagamento</DialogTitle>
                    <DialogDescription>
                      Deseja marcar este atendimento como pago via{" "}
                      {
                        PAYMENT_METHOD_OPTIONS.find(
                          (m) => m.value === selectedMethod,
                        )?.label
                      }
                      ?
                    </DialogDescription>
                  </DialogHeader>

                  <Button
                    onClick={() => {
                      onMarkAsPaid?.(id, selectedMethod as PaymentMethod);

                      setConfirmPaymentOpen(false);
                    }}
                  >
                    Confirmar
                  </Button>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
