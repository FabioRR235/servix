"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatPhone } from "@/lib/formatters/phone";
import {
  ArrowLeft,
  BanknoteX,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Mail,
  Phone,
  ReceiptText,
  Star,
  XCircle,
} from "lucide-react";

import { Avatar } from "@/components/shared/avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import { useAppointmentsByClientId } from "@/hooks/useAppointments";
import { useClientById } from "@/hooks/useClients";

interface Props {
  id: string;
}

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("pt-BR");
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getPaymentStyle(paymentStatus: string) {
  if (paymentStatus === "PAID") {
    return {
      card: "border-emerald-200 bg-emerald-50/70",
      icon: "bg-emerald-100 text-emerald-700",
      text: "text-emerald-700",
      label: "Pagamento confirmado",
    };
  }

  return {
    card: "border-amber-200 bg-amber-50/70",
    icon: "bg-amber-100 text-amber-700",
    text: "text-amber-700",
    label: "Pagamento pendente",
  };
}

function getAppointmentStyle(status: string) {
  if (status === "COMPLETED") {
    return {
      icon: CheckCircle2,
      className: "bg-emerald-100 text-emerald-700 border-emerald-200",
      label: "Concluído",
    };
  }

  if (status === "CANCELLED" || status === "NO_SHOW") {
    return {
      icon: XCircle,
      className: "bg-red-100 text-red-700 border-red-200",
      label: status === "NO_SHOW" ? "Não compareceu" : "Cancelado",
    };
  }

  return {
    icon: CalendarDays,
    className: "bg-primary/10 text-primary border-primary/20",
    label: "Agendado",
  };
}

export default function ClienteDetalhesClient({ id }: Props) {
  const [showPendentes, setShowPendentes] = useState(false);

  const { data: cliente, isLoading: isClientLoading } = useClientById(id);

  const { data: appointments = [], isLoading: isAppointmentsLoading } =
    useAppointmentsByClientId(id);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      if (showPendentes) return appointment.paymentStatus === "PENDING";
      return true;
    });
  }, [appointments, showPendentes]);

  const resumo = useMemo(() => {
    return appointments.reduce(
      (acc, appointment) => {
        const total = appointment.services.reduce(
          (sum, service) => sum + service.price,
          0,
        );

        acc.total += total;

        if (appointment.paymentStatus === "PAID") {
          acc.pago += total;
        } else {
          acc.pendente += total;
        }

        return acc;
      },
      {
        total: 0,
        pago: 0,
        pendente: 0,
      },
    );
  }, [appointments]);

  if (isClientLoading) {
    return (
      <div className="space-y-4 p-4">
        <div className="h-10 w-28 animate-pulse rounded-xl bg-muted" />
        <div className="h-32 animate-pulse rounded-2xl bg-muted" />
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (!cliente) {
    return (
      <div className="p-4">
        <div className="rounded-2xl border bg-white p-6 text-center">
          <h1 className="text-lg font-semibold">Cliente não encontrado</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Não conseguimos localizar os dados deste cliente.
          </p>

          <Link
            href="/admin/clientes"
            className="mt-5 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
          >
            Voltar para clientes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 pb-10">
      <Link
        href="/admin/clientes"
        className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2 text-sm font-semibold text-foreground shadow-sm transition hover:bg-muted/40"
      >
        <ArrowLeft className="size-4" />
        Voltar
      </Link>

      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar
              nome={cliente.name.charAt(0) || "?"}
              src={cliente.avatarUrl}
              size="md"
            />

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Cliente
              </p>

              <h1 className="text-xl font-bold text-foreground">
                {cliente.name}
              </h1>
            </div>
          </div>

          <div className="grid gap-2 text-sm sm:min-w-72">
            <div className="flex items-center gap-2 rounded-xl bg-muted/40 px-3 py-2">
              <Phone className="size-4 text-primary" />
              <span className="truncate">
                {cliente.phone ? formatPhone(cliente.phone) : "Sem telefone"}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-muted/40 px-3 py-2">
              <Mail className="size-4 text-primary" />
              <span className="truncate">{cliente.email || "Sem e-mail"}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ReceiptText className="size-5" />
          </div>

          <p className="text-xs font-medium text-muted-foreground">
            Total em serviços
          </p>

          <strong className="mt-1 block text-xl text-foreground">
            {formatCurrency(resumo.total)}
          </strong>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
          <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="size-5" />
          </div>

          <p className="text-xs font-medium text-emerald-700">Total recebido</p>

          <strong className="mt-1 block text-xl text-emerald-800">
            {formatCurrency(resumo.pago)}
          </strong>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
          <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <BanknoteX className="size-5" />
          </div>

          <p className="text-xs font-medium text-amber-700">Total pendente</p>

          <strong className="mt-1 block text-xl text-amber-800">
            {formatCurrency(resumo.pendente)}
          </strong>
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold">Agendamentos</h2>
            <p className="text-sm text-muted-foreground">
              Histórico de serviços, pagamentos e avaliações do cliente.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowPendentes((value) => !value)}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              showPendentes
                ? "bg-amber-500 text-white"
                : "bg-muted text-foreground hover:bg-muted/70"
            }`}
          >
            <BanknoteX className="size-4" />
            {showPendentes ? "Mostrar todos" : "Ver pendentes"}
          </button>
        </div>
      </section>

      <div className="space-y-4">
        {isAppointmentsLoading ? (
          <div className="rounded-2xl border bg-white p-6 text-sm text-muted-foreground">
            Carregando agendamentos...
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="rounded-2xl border bg-white p-6 text-center">
            <h3 className="font-semibold">Nenhum agendamento encontrado</h3>

            <p className="mt-1 text-sm text-muted-foreground">
              Não há registros para o filtro selecionado.
            </p>
          </div>
        ) : (
          filteredAppointments.map((appointment) => {
            const total = appointment.services.reduce(
              (acc, service) => acc + service.price,
              0,
            );

            const paymentStyle = getPaymentStyle(appointment.paymentStatus);
            const appointmentStyle = getAppointmentStyle(appointment.status);
            const AppointmentIcon = appointmentStyle.icon;

            return (
              <article
                key={appointment.id}
                className={`overflow-hidden rounded-2xl border shadow-sm ${paymentStyle.card}`}
              >
                <div className="flex flex-col gap-4 bg-white/70 p-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${appointmentStyle.className}`}
                      >
                        <AppointmentIcon className="size-3.5" />
                        {appointmentStyle.label}
                      </span>

                      <StatusBadge
                        type="pagamento"
                        status={appointment.paymentStatus}
                      />

                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                          appointment.isReviewed
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        <Star className="size-3.5" />
                        {appointment.isReviewed ? "Avaliado" : "Não avaliado"}
                      </span>
                    </div>

                    <div className="grid gap-2 text-sm sm:grid-cols-2">
                      <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
                        <CalendarDays className="size-4 text-primary" />
                        <span>{formatDate(appointment.startsAt)}</span>
                      </div>

                      <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
                        <Clock className="size-4 text-primary" />
                        <span>{formatTime(appointment.startsAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white px-4 py-3 text-left sm:text-right">
                    <p className="text-xs font-medium text-muted-foreground">
                      Total do atendimento
                    </p>

                    <strong className="text-xl text-primary">
                      {formatCurrency(total)}
                    </strong>
                  </div>
                </div>

                <div className="space-y-3 p-4">
                  <div className="flex items-center gap-2">
                    <CreditCard className={`size-4 ${paymentStyle.text}`} />

                    <span
                      className={`text-sm font-semibold ${paymentStyle.text}`}
                    >
                      {paymentStyle.label}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {appointment.services.map((service) => (
                      <div
                        key={service.id}
                        className="flex items-center justify-between rounded-xl bg-white px-3 py-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold">{service.name}</p>
                          <p className="text-xs text-muted-foreground">
                            Serviço realizado
                          </p>
                        </div>

                        <strong>{formatCurrency(service.price)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}