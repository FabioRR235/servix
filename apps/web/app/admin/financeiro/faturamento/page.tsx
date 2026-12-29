"use client";

import { EmptyState } from "@/components/shared/emptys-state";
import { FinancialSummaryCards } from "@/components/financial/financial-summary-cards";
import { Calendar, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useFinancialTransactions } from "@/hooks/useFinancialTransactions";
import type { PaymentMethod, PaymentStatus } from "@/types";
import { FinancialTransactionCard } from "@/components/financial/FinancialTransactionCard";
import { cn } from "@/lib/utils";

type QuickFilter = "today" | "last7Days" | "month" | "custom" | "all";

type PaymentFilter = "ALL" | PaymentStatus;

type PaymentMethodFilter = "ALL" | PaymentMethod;

function formatDateInput(date: Date) {
  return date.toLocaleDateString("en-CA");
}

const today = formatDateInput(new Date());

export default function FaturamentoPage() {
  const [startDate, setStartDate] = useState(today);

  const [endDate, setEndDate] = useState(today);

  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("ALL");

  const [paymentMethodFilter, setPaymentMethodFilter] =
    useState<PaymentMethodFilter>("ALL");

  const [quickFilter, setQuickFilter] = useState<QuickFilter>("today");

  const queryClient = useQueryClient();
  const { data: transactions = [], isLoading } = useFinancialTransactions({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  function applyToday() {
    setStartDate(today);
    setEndDate(today);
    setQuickFilter("today");
  }

  function applyLast7Days() {
    const date = new Date();

    date.setDate(date.getDate() - 6);

    setStartDate(formatDateInput(date));
    setEndDate(today);
    setQuickFilter("last7Days");
  }

  function applyThisMonth() {
    const date = new Date();

    const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);

    setStartDate(formatDateInput(firstDay));
    setEndDate(today);
    setQuickFilter("month");
  }

  function applyAllHistory() {
    setStartDate("");
    setEndDate("");
    setQuickFilter("all");
  }

  function quickFilterStyle(active: boolean) {
    return cn(
      "px-5 py-2 rounded-lg text-md cursor-pointer transition-all",
      active
        ? "bg-primary text-primary-foreground shadow-sm"
        : "text-muted-foreground hover:text-foreground",
    );
  }

  function statusFilterStyle(active: boolean) {
    return cn(
      "flex items-center gap-2 rounded-full border px-4 py-2 cursor-pointer text-sm transition-all",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "bg-white hover:bg-muted/40",
    );
  }

  const dateFilteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      if (
        transaction.appointmentStatus === "CANCELLED" ||
        transaction.appointmentStatus === "NO_SHOW"
      ) {
        return false;
      }

      const transactionDay =
        transaction.businessDate ?? transaction.occurredAt.slice(0, 10);

      const matchesDate =
        (!startDate || transactionDay >= startDate) &&
        (!endDate || transactionDay <= endDate);

      return matchesDate;
    });
  }, [transactions, startDate, endDate]);

  const filteredTransactions = useMemo(() => {
    return dateFilteredTransactions.filter((transaction) => {
      const matchesPayment =
        paymentFilter === "ALL" || transaction.paymentStatus === paymentFilter;

      const matchesMethod =
        paymentMethodFilter === "ALL" ||
        transaction.paymentMethod === paymentMethodFilter;

      return matchesPayment && matchesMethod;
    });
  }, [dateFilteredTransactions, paymentFilter, paymentMethodFilter]);

  function formatGroupDate(date: string) {
    const [year, month, day] = date.split("-");

    return `${day}/${month}/${year}`;
  }
  const groupedTransactions = useMemo(() => {
    return filteredTransactions.reduce<
      Record<string, typeof filteredTransactions>
    >((acc, transaction) => {
      const dateKey =
        transaction.businessDate ?? transaction.occurredAt.slice(0, 10);

      if (!acc[dateKey]) {
        acc[dateKey] = [];
      }

      acc[dateKey].push(transaction);

      return acc;
    }, {});
  }, [filteredTransactions]);

  const summary = useMemo(() => {
    return dateFilteredTransactions.reduce(
      (acc, transaction) => {
        if (
          transaction.appointmentStatus === "CANCELLED" ||
          transaction.appointmentStatus === "NO_SHOW"
        ) {
          return acc;
        }

        if (transaction.paymentStatus !== "WAIVED") {
          acc.expected += transaction.amount;
        }

        if (
          transaction.appointmentStatus === "COMPLETED" &&
          transaction.paymentStatus === "PAID"
        ) {
          acc.received += transaction.amount;
        } else if (
          transaction.appointmentStatus === "COMPLETED" &&
          transaction.paymentStatus === "PENDING"
        ) {
          acc.pending += transaction.amount;
        }

        return acc;
      },
      {
        expected: 0,
        received: 0,
        pending: 0,
      },
    );
  }, [dateFilteredTransactions]);

  async function handleMarkAsPaid(appointmentId: string, method: PaymentMethod) {
    try {
      const res = await fetch(`/api/admin/appointments/${appointmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentStatus: "PAID",
          paymentMethod: method,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(err?.error ?? "Erro ao registrar pagamento.");
        return;
      }
      toast.success("Pagamento registrado!");
      await queryClient.invalidateQueries({ queryKey: ["financial-transactions"] });
      await queryClient.invalidateQueries({ queryKey: ["appointments"] });
    } catch {
      toast.error("Erro de conexão ao registrar pagamento.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Faturamento</h1>

        <p className="text-sm text-muted-foreground">
          Controle financeiro dos atendimentos realizados.
        </p>
      </div>

      <FinancialSummaryCards
        expected={summary.expected}
        received={summary.received}
        pending={summary.pending}
      />

      <div className="">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          {/* Lado esquerdo */}
          <div className="flex flex-col gap-4">
            {/* Período */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Quick Filters */}
              <div className="flex rounded-xl border bg-muted/30 ">
                <button
                  onClick={applyToday}
                  className={quickFilterStyle(quickFilter === "today")}
                >
                  Hoje
                </button>

                <button
                  onClick={applyLast7Days}
                  className={quickFilterStyle(quickFilter === "last7Days")}
                >
                  Últimos 7 dias
                </button>

                <button
                  onClick={applyThisMonth}
                  className={quickFilterStyle(quickFilter === "month")}
                >
                  Este mês
                </button>
                <button
                  onClick={applyAllHistory}
                  className={quickFilterStyle(quickFilter === "all")}
                >
                  Todo histórico
                </button>
              </div>

              {/* Datas */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setQuickFilter("custom");
                    }}
                    className="
                    h-10
                    rounded-xl
                    border
                    bg-background
                    pl-10
                    pr-3
                    text-sm
                  "
                  />
                </div>

                <span className="text-sm text-muted-foreground">até</span>

                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setQuickFilter("custom");
                    }}
                    className="
                    h-10
                    rounded-xl
                    border
                    bg-background
                    pl-10
                    pr-3
                    text-sm
                  "
                  />
                </div>
              </div>
            </div>

            {/* Status */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setPaymentFilter("ALL")}
                className={statusFilterStyle(paymentFilter === "ALL")}
              >
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Todos
              </button>

              <button
                onClick={() => setPaymentFilter("PAID")}
                className={statusFilterStyle(paymentFilter === "PAID")}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Pago
              </button>

              <button
                onClick={() => setPaymentFilter("PENDING")}
                className={statusFilterStyle(paymentFilter === "PENDING")}
              >
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Pendente
              </button>

              <button
                onClick={() => setPaymentFilter("WAIVED")}
                className={statusFilterStyle(paymentFilter === "WAIVED")}
              >
                <span className="h-2 w-2 rounded-full bg-slate-400" />
                Dispensado
              </button>
            </div>

            {/* Método de pagamento */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setPaymentMethodFilter("ALL")}
                className={statusFilterStyle(paymentMethodFilter === "ALL")}
              >
                Todos os métodos
              </button>

              <button
                onClick={() => setPaymentMethodFilter("PIX")}
                className={statusFilterStyle(paymentMethodFilter === "PIX")}
              >
                PIX
              </button>

              <button
                onClick={() => setPaymentMethodFilter("CASH")}
                className={statusFilterStyle(paymentMethodFilter === "CASH")}
              >
                Dinheiro
              </button>

              <button
                onClick={() => setPaymentMethodFilter("CREDIT_CARD")}
                className={statusFilterStyle(
                  paymentMethodFilter === "CREDIT_CARD",
                )}
              >
                Crédito
              </button>

              <button
                onClick={() => setPaymentMethodFilter("DEBIT_CARD")}
                className={statusFilterStyle(
                  paymentMethodFilter === "DEBIT_CARD",
                )}
              >
                Débito
              </button>
            </div>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Serviços realizados</h2>

        {!isLoading && filteredTransactions.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Nenhum serviço no período"
            description="Os atendimentos fechados aparecerão aqui."
          />
        ) : (
          <div className="space-y-8">
            {Object.entries(groupedTransactions)
              .sort(([a], [b]) => b.localeCompare(a))
              .map(([date, transactions]) => (
                <div key={date} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-md font-semibold uppercase tracking-wider text-muted-foreground">
                      {formatGroupDate(date)}
                    </span>

                    <div className="h-px flex-1 bg-border" />

                    <span className="text-md text-muted-foreground">
                      {transactions.length} atendimentos
                    </span>
                  </div>

                  <div className="space-y-3">
                    {transactions.map((transaction) => (
                      <FinancialTransactionCard
                        key={transaction.id}
                        id={transaction.appointmentId}
                        clientName={transaction.clientName}
                        serviceNames={transaction.serviceNames}
                        amount={transaction.amount}
                        occurredAt={transaction.occurredAt}
                        paymentStatus={transaction.paymentStatus}
                        paymentMethod={transaction.paymentMethod}
                        appointmentStatus={transaction.appointmentStatus}
                        onMarkAsPaid={handleMarkAsPaid}
                      />
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}
