"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  AlertTriangle,
  Banknote,
  ClipboardList,
  CreditCard,
  Loader2,
  LogOut,
  QrCode,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { PendingCashClosingDay } from "@/lib/cash-closing";
import { useAuthStore } from "@/store/auth.store";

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

export function PendingCashClosingGate({
  initialPending,
  canCloseCash,
}: PendingCashClosingGateProps) {
  const [pending, setPending] = useState<PendingCashClosingDay[]>(initialPending);
  const [submitting, setSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();
  const setCliente = useAuthStore((s) => s.setCliente);

  const current = pending[0];
  if (!current) return null;

  async function handleCloseDay() {
    if (!current || submitting) return;

    try {
      setSubmitting(true);
      const res = await fetch("/api/admin/cash-closings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessDate: current.businessDate,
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600">
            <AlertTriangle className="size-6" />
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold">Fechamento de caixa pendente</h2>
            <p className="text-sm text-muted-foreground">
              Existe um fechamento pendente referente a um dia anterior. Realize
              o fechamento para continuar utilizando o sistema.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-border bg-muted/30 p-4">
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

          <p className="mt-2 text-3xl font-bold tracking-tight">
            {formatCurrency(current.totalAmount)}
          </p>
          <p className="text-xs text-muted-foreground">
            Total efetivamente recebido no dia
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-background p-3">
              <Banknote className="size-4 shrink-0 text-emerald-600" />
              <div>
                <p className="text-xs text-muted-foreground">Dinheiro</p>
                <p className="text-sm font-semibold">
                  {formatCurrency(current.cashAmount)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-background p-3">
              <QrCode className="size-4 shrink-0 text-teal-600" />
              <div>
                <p className="text-xs text-muted-foreground">PIX</p>
                <p className="text-sm font-semibold">
                  {formatCurrency(current.pixAmount)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-background p-3">
              <CreditCard className="size-4 shrink-0 text-blue-600" />
              <div>
                <p className="text-xs text-muted-foreground">Cartão</p>
                <p className="text-sm font-semibold">
                  {formatCurrency(current.cardAmount)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-background p-3">
              <ClipboardList className="size-4 shrink-0 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Atendimentos</p>
                <p className="text-sm font-semibold">
                  {current.appointmentsCount}
                </p>
              </div>
            </div>
          </div>

          {current.pendingAmount > 0 && (
            <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">
              Observação: existem {formatCurrency(current.pendingAmount)} em
              atendimentos concluídos com pagamento pendente neste dia (não
              incluídos no total recebido).
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-between">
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

          {canCloseCash ? (
            <Button
              type="button"
              onClick={() => void handleCloseDay()}
              disabled={submitting}
              className="cursor-pointer gap-2"
            >
              {submitting && <Loader2 className="size-4 animate-spin" />}
              Realizar fechamento
            </Button>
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
