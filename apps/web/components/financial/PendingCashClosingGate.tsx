"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Loader2,
  LogOut,
  QrCode,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PendingCashClosingDay } from "@/lib/cash-closing";
import { useAuthStore } from "@/store/auth.store";

type PendingAppointmentRow = {
  id: string;
  clientName: string;
  clientEmail: string | null;
  serviceNames: string[];
  startsAt: string;
  endsAt: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELED" | "NO_SHOW";
  paymentStatus: "PENDING" | "PAID" | "WAIVED";
  paymentMethod: "PIX" | "CASH" | "CREDIT_CARD" | "DEBIT_CARD" | "ON_CREDIT" | null;
  totalAmount: number;
};

type PendingCashClosingGateProps = {
  initialPending: PendingCashClosingDay[];
  canCloseCash: boolean;
};

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDateBr(dateStr: string) {
  const [year, month, day] = dateStr.split("-");
  return `${day}/${month}/${year}`;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function PendingCashClosingGate({
  initialPending,
  canCloseCash,
}: PendingCashClosingGateProps) {
  const [pending, setPending] = useState<PendingCashClosingDay[]>(initialPending);
  const [appointments, setAppointments] = useState<PendingAppointmentRow[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [confirmStep, setConfirmStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();
  const setCliente = useAuthStore((s) => s.setCliente);

  const current = pending[0];

  useEffect(() => {
    if (!current || !canCloseCash) return;
    let active = true;
    setLoadingAppointments(true);
    setConfirmStep(false);

    fetch(`/api/admin/cash-closings?date=${encodeURIComponent(current.businessDate)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { appointments?: PendingAppointmentRow[] } | null) => {
        if (!active) return;
        setAppointments(data?.appointments ?? []);
      })
      .catch(() => {
        if (!active) return;
        toast.error("Não foi possível carregar os atendimentos do dia.");
      })
      .finally(() => {
        if (active) setLoadingAppointments(false);
      });

    return () => {
      active = false;
    };
  }, [current, canCloseCash]);

  const liveTotals = useMemo(() => {
    let expected = 0;
    let received = 0;
    let pendingAmount = 0;
    let cashAmount = 0;
    let pixAmount = 0;
    let cardAmount = 0;
    let otherAmount = 0;
    let activeCount = 0;
    let completedCount = 0;
    let canceledCount = 0;
    let noShowCount = 0;

    for (const appt of appointments) {
      if (appt.status === "CANCELED") {
        canceledCount += 1;
        continue;
      }
      if (appt.status === "NO_SHOW") {
        noShowCount += 1;
        continue;
      }

      activeCount += 1;
      if (appt.status === "COMPLETED") completedCount += 1;
      if (appt.paymentStatus !== "WAIVED") expected += appt.totalAmount;

      if (appt.status === "COMPLETED" && appt.paymentStatus === "PAID") {
        received += appt.totalAmount;
        if (appt.paymentMethod === "CASH") cashAmount += appt.totalAmount;
        else if (appt.paymentMethod === "PIX") pixAmount += appt.totalAmount;
        else if (
          appt.paymentMethod === "CREDIT_CARD" ||
          appt.paymentMethod === "DEBIT_CARD"
        ) {
          cardAmount += appt.totalAmount;
        } else {
          otherAmount += appt.totalAmount;
        }
      } else if (
        appt.status === "COMPLETED" &&
        appt.paymentStatus === "PENDING"
      ) {
        pendingAmount += appt.totalAmount;
      }
    }

    return {
      expected,
      received,
      pendingAmount,
      cashAmount,
      pixAmount,
      cardAmount,
      otherAmount,
      activeCount,
      completedCount,
      canceledCount,
      noShowCount,
    };
  }, [appointments]);

  if (!current) return null;

  function updateRow(
    id: string,
    patch: Partial<Pick<PendingAppointmentRow, "status" | "paymentStatus" | "paymentMethod">>,
  ) {
    setAppointments((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const nextStatus = patch.status ?? row.status;
        const nextPaymentStatus =
          nextStatus !== "COMPLETED"
            ? "PENDING"
            : (patch.paymentStatus ?? row.paymentStatus);
        const nextPaymentMethod =
          nextStatus !== "COMPLETED" || nextPaymentStatus !== "PAID"
            ? null
            : (patch.paymentMethod !== undefined
                ? patch.paymentMethod
                : row.paymentMethod);

        return {
          ...row,
          status: nextStatus,
          paymentStatus: nextPaymentStatus,
          paymentMethod: nextPaymentMethod,
        };
      }),
    );
  }

  function handleReviewBeforeConfirm() {
    const paidWithoutMethod = appointments.filter(
      (a) =>
        a.status === "COMPLETED" &&
        a.paymentStatus === "PAID" &&
        !a.paymentMethod,
    );
    if (paidWithoutMethod.length > 0) {
      toast.error(
        `${paidWithoutMethod.length} pagamento(s) marcado(s) como pago estão sem método definido.`,
      );
      return;
    }
    setConfirmStep(true);
  }

  async function handleCloseDay() {
    if (!current || submitting) return;

    try {
      setSubmitting(true);
      const res = await fetch("/api/admin/cash-closings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessDate: current.businessDate,
          updates: appointments.map((a) => ({
            appointmentId: a.id,
            status: a.status,
            paymentStatus: a.paymentStatus,
            paymentMethod: a.paymentMethod,
          })),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(err?.error ?? "Não foi possível realizar o fechamento.");
        return;
      }

      toast.success(
        `Fechamento de ${formatDateBr(current.businessDate)} realizado com sucesso!`,
      );

      const remaining = pending.slice(1);
      setPending(remaining);
      setConfirmStep(false);

      if (remaining.length === 0) {
        router.refresh();
      }
    } catch {
      toast.error("Erro de conexão ao realizar fechamento.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      setLoggingOut(true);
      setCliente(null);
      await signOut({ callbackUrl: "/adminLogin" });
    } finally {
      setLoggingOut(false);
    }
  }

  const displayTotals =
    appointments.length > 0
      ? liveTotals
      : {
          expected: current.expectedAmount,
          received: current.totalAmount,
          pendingAmount: current.pendingAmount,
          cashAmount: current.cashAmount,
          pixAmount: current.pixAmount,
          cardAmount: current.cardAmount,
          otherAmount: current.otherAmount,
          activeCount: current.appointmentsCount,
          completedCount: current.paidAppointmentsCount,
          canceledCount: 0,
          noShowCount: 0,
        };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600">
            {confirmStep ? (
              <CheckCircle2 className="size-6 text-emerald-600" />
            ) : (
              <AlertTriangle className="size-6" />
            )}
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold">
              {confirmStep
                ? "Confirmar fechamento de caixa"
                : "Fechamento de caixa pendente"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {confirmStep
                ? `Revise os totais finais de ${formatDateBr(current.businessDate)} antes de concluir.`
                : "Revise os atendimentos do dia anterior, ajuste os status e métodos de pagamento e realize o fechamento para continuar."}
            </p>
          </div>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto pr-1">
          {/* Totals Summary */}
          <div className="rounded-2xl border border-border bg-muted/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-600">
                FECHAMENTO PENDENTE · {formatDateBr(current.businessDate)}
              </span>

              {pending.length > 1 && (
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                  1 de {pending.length} dias pendentes
                </span>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-3xl font-bold tracking-tight">
                  {formatCurrency(displayTotals.received)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Total efetivamente recebido no dia
                </p>
              </div>
              {displayTotals.pendingAmount > 0 && (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                  Pendente: {formatCurrency(displayTotals.pendingAmount)}
                </p>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex items-center gap-2 rounded-xl border border-border bg-background p-2.5">
                <Banknote className="size-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-[11px] text-muted-foreground">Dinheiro</p>
                  <p className="text-sm font-semibold">
                    {formatCurrency(displayTotals.cashAmount)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-border bg-background p-2.5">
                <QrCode className="size-4 shrink-0 text-teal-600" />
                <div>
                  <p className="text-[11px] text-muted-foreground">PIX</p>
                  <p className="text-sm font-semibold">
                    {formatCurrency(displayTotals.pixAmount)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-border bg-background p-2.5">
                <CreditCard className="size-4 shrink-0 text-blue-600" />
                <div>
                  <p className="text-[11px] text-muted-foreground">Cartão</p>
                  <p className="text-sm font-semibold">
                    {formatCurrency(displayTotals.cardAmount)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-border bg-background p-2.5">
                <ClipboardList className="size-4 shrink-0 text-primary" />
                <div>
                  <p className="text-[11px] text-muted-foreground">Ativos</p>
                  <p className="text-sm font-semibold">
                    {displayTotals.activeCount}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Appointments list (step 1) */}
          {canCloseCash && !confirmStep && (
            <div className="mt-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Atendimentos do dia ({appointments.length})
              </p>

              {loadingAppointments ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-border p-6 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Carregando atendimentos...
                </div>
              ) : appointments.length === 0 ? (
                <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">
                  Nenhum atendimento encontrado para este dia.
                </p>
              ) : (
                appointments.map((appt) => {
                  const isExcluded =
                    appt.status === "CANCELED" || appt.status === "NO_SHOW";
                  return (
                    <div
                      key={appt.id}
                      className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{appt.clientName}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatTime(appt.startsAt)} · {appt.serviceNames.join(", ")}
                        </p>
                        <p
                          className={`mt-1 text-sm font-bold ${isExcluded ? "text-red-500 line-through" : ""}`}
                        >
                          {formatCurrency(appt.totalAmount)}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <Select
                          value={appt.status}
                          onValueChange={(v) =>
                            updateRow(appt.id, {
                              status: v as PendingAppointmentRow["status"],
                            })
                          }
                        >
                          <SelectTrigger className="h-9 min-w-[130px] rounded-xl text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PENDING">Pendente</SelectItem>
                            <SelectItem value="CONFIRMED">Confirmado</SelectItem>
                            <SelectItem value="COMPLETED">Concluído</SelectItem>
                            <SelectItem value="CANCELED">Cancelado</SelectItem>
                            <SelectItem value="NO_SHOW">Faltou</SelectItem>
                          </SelectContent>
                        </Select>

                        <Select
                          disabled={appt.status !== "COMPLETED"}
                          value={appt.paymentStatus}
                          onValueChange={(v) =>
                            updateRow(appt.id, {
                              paymentStatus:
                                v as PendingAppointmentRow["paymentStatus"],
                            })
                          }
                        >
                          <SelectTrigger className="h-9 min-w-[120px] rounded-xl text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PENDING">Pendente</SelectItem>
                            <SelectItem value="PAID">Pago</SelectItem>
                            <SelectItem value="WAIVED">Cortesia</SelectItem>
                          </SelectContent>
                        </Select>

                        <Select
                          disabled={
                            appt.status !== "COMPLETED" ||
                            appt.paymentStatus !== "PAID"
                          }
                          value={appt.paymentMethod ?? ""}
                          onValueChange={(v) =>
                            updateRow(appt.id, {
                              paymentMethod:
                                v as PendingAppointmentRow["paymentMethod"],
                            })
                          }
                        >
                          <SelectTrigger className="h-9 min-w-[125px] rounded-xl text-xs">
                            <SelectValue placeholder="Método" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PIX">PIX</SelectItem>
                            <SelectItem value="CASH">Dinheiro</SelectItem>
                            <SelectItem value="DEBIT_CARD">Débito</SelectItem>
                            <SelectItem value="CREDIT_CARD">Crédito</SelectItem>
                            <SelectItem value="ON_CREDIT">Fiado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Confirmation summary (step 2) */}
          {confirmStep && (
            <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm">
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                Tudo pronto para finalizar o caixa de {formatDateBr(current.businessDate)}.
              </p>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                <li>• Atendimentos ativos: {displayTotals.activeCount}</li>
                <li>• Cancelados: {displayTotals.canceledCount} · Faltas: {displayTotals.noShowCount}</li>
                <li>• Total previsto: {formatCurrency(displayTotals.expected)}</li>
                <li>• Total recebido: {formatCurrency(displayTotals.received)}</li>
                <li>• Total pendente (não recebido): {formatCurrency(displayTotals.pendingAmount)}</li>
              </ul>
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-2 border-t pt-4 sm:flex-row sm:justify-between">
          {confirmStep ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmStep(false)}
              disabled={submitting}
              className="cursor-pointer gap-2"
            >
              <ArrowLeft className="size-4" />
              Voltar e revisar
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleLogout()}
              disabled={loggingOut || submitting}
              className="cursor-pointer gap-2"
            >
              <LogOut className="size-4" />
              {loggingOut ? "Saindo..." : "Sair"}
            </Button>
          )}

          {canCloseCash ? (
            confirmStep ? (
              <Button
                type="button"
                onClick={() => void handleCloseDay()}
                disabled={submitting}
                className="cursor-pointer gap-2"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Confirmar fechamento
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleReviewBeforeConfirm}
                disabled={loadingAppointments}
                className="cursor-pointer gap-2"
              >
                Revisar e fechar caixa
              </Button>
            )
          ) : (
            <p className="self-center text-xs font-medium text-muted-foreground">
              Solicite a um administrador para realizar o fechamento pendente.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
