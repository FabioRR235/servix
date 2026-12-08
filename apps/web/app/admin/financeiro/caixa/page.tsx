"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { FinancialSummaryCards } from "@/components/financial/financial-summary-cards";
import { AppointmentCashClosingCard } from "@/components/financial/appointmentCashClosing";

import { useAppointmentSummaries } from "@/hooks/useAppointments";
import { mapUiStatusToApi } from "@/services/appointments.service";

import {
  type AppointmentStatus,
  type AppointmentSummary,
  type PaymentMethod,
  type PaymentStatus,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Boxes } from "lucide-react";
import CashClosingModal from "@/components/financial/cashClosingModal";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { calculateFinancialSummary } from "@/lib/calculateFinancialSummary";

function isToday(date: string) {
  const currentDate = new Date().toLocaleDateString("en-CA");
  const appointmentDate = new Date(date).toLocaleDateString("en-CA");
  return currentDate === appointmentDate;
}

export default function CaixaPage() {
  type AppointmentOperationState = {
    status: AppointmentStatus;
    paymentStatus: PaymentStatus;
    paymentMethod: PaymentMethod | null;
  };

  const [appointmentOverrides, setAppointmentOverrides] = useState<
    Record<string, AppointmentOperationState>
  >({});

  const [modalAberto, setModalAberto] = useState(false);
  const [cashClosingModalOpen, setCashClosingModalOpen] = useState(false);

  const [selectedAppointmentId, setSelectedAppointmentId] = useState<
    string | null
  >(null);

  const queryClient = useQueryClient();
  const { data = [], isLoading } = useAppointmentSummaries();

  const appointments = useMemo<AppointmentSummary[]>(() => {
    return data
      .filter((appointment) => isToday(appointment.startsAt))
      .map((appointment) => ({
        ...appointment,
        status:
          appointmentOverrides[appointment.id]?.status ?? appointment.status,
        paymentStatus:
          appointmentOverrides[appointment.id]?.paymentStatus ??
          appointment.paymentStatus,
        paymentMethod:
          appointmentOverrides[appointment.id]?.paymentMethod ??
          appointment.paymentMethod ??
          null,
      }));
  }, [data, appointmentOverrides]);

  const financialSummary = useMemo(
    () => calculateFinancialSummary(appointments),
    [appointments],
  );

  async function persistAppointmentUpdate(
    id: string,
    payload: {
      status?: string;
      paymentStatus?: PaymentStatus;
      paymentMethod?: PaymentMethod | null;
    },
  ) {
    try {
      const res = await fetch(`/api/admin/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(err?.error ?? "Erro ao atualizar agendamento.");
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["appointment-summaries"] });
      await queryClient.invalidateQueries({ queryKey: ["appointments"] });
    } catch {
      toast.error("Erro de conexão ao salvar alteração.");
    }
  }

  function handlePaymentStatusChange(id: string, status: PaymentStatus) {
    const appointment = appointments.find((item) => item.id === id);

    if (!appointment) return;

    if (appointment.paymentStatus === "PAID" && status === "PENDING") {
      setSelectedAppointmentId(id);
      setModalAberto(true);
      return;
    }

    const method =
      status === "PENDING" ? null : (appointment.paymentMethod ?? null);

    if (status === "PAID" && !method) {
      toast.error("Selecione o método de pagamento antes de marcar como pago.");
      return;
    }

    setAppointmentOverrides((current) => ({
      ...current,
      [id]: {
        status: current[id]?.status ?? appointment.status,
        paymentStatus: status,
        paymentMethod: method,
      },
    }));

    void persistAppointmentUpdate(id, {
      paymentStatus: status,
      paymentMethod: method,
    });
  }

  function handleAttendanceStatusChange(id: string, status: AppointmentStatus) {
    const appointment = appointments.find((item) => item.id === id);
    const nextPaymentStatus =
      status !== "COMPLETED"
        ? "PENDING"
        : (appointment?.paymentStatus ?? "PENDING");
    const nextPaymentMethod =
      status !== "COMPLETED" ? null : (appointment?.paymentMethod ?? null);

    setAppointmentOverrides((current) => ({
      ...current,
      [id]: {
        status,
        paymentStatus: nextPaymentStatus,
        paymentMethod: nextPaymentMethod,
      },
    }));

    void persistAppointmentUpdate(id, {
      status: mapUiStatusToApi(status),
    });
  }

  function handlePaymentMethodChange(id: string, paymentMethod: PaymentMethod) {
    const appointment = appointments.find((item) => item.id === id);
    setAppointmentOverrides((current) => ({
      ...current,
      [id]: {
        status: current[id]?.status ?? appointment?.status ?? "COMPLETED",
        paymentStatus:
          current[id]?.paymentStatus ?? appointment?.paymentStatus ?? "PENDING",
        paymentMethod,
      },
    }));

    void persistAppointmentUpdate(id, { paymentMethod });
  }

  function confirmPendingChange() {
    if (!selectedAppointmentId) return;

    const appointment = appointments.find((item) => item.id === selectedAppointmentId);
    setAppointmentOverrides((current) => ({
      ...current,
      [selectedAppointmentId]: {
        status: current[selectedAppointmentId]?.status ?? appointment?.status ?? "COMPLETED",
        paymentStatus: "PENDING",
        paymentMethod: null,
      },
    }));

    void persistAppointmentUpdate(selectedAppointmentId, {
      paymentStatus: "PENDING",
      paymentMethod: null,
    });

    setModalAberto(false);
    setSelectedAppointmentId(null);
  }

  function closeModal() {
    setModalAberto(false);

    setSelectedAppointmentId(null);
  }

  const paidWithoutMethodCount = appointments.filter(
    (appointment) =>
      appointment.paymentStatus === "PAID" && !appointment.paymentMethod,
  ).length;

  function handleOpenCashClosingModal() {
    const hasScheduledAppointments = appointments.some(
      (appointment) => appointment.status === "SCHEDULED",
    );

    if (hasScheduledAppointments) {
      toast.error("Existem atendimentos ainda agendados.");

      return;
    }

    const paidWithoutMethod = appointments.some(
      (appointment) =>
        appointment.paymentStatus === "PAID" && !appointment.paymentMethod,
    );

    if (paidWithoutMethod) {
      toast.error(
        `${paidWithoutMethodCount} pagamento(s) estão sem método definido.`,
      );
      return;
    }

    const cancelledAndPaid = appointments.some(
      (appointment) =>
        appointment.status === "CANCELLED" &&
        appointment.paymentStatus === "PAID",
    );

    if (cancelledAndPaid) {
      toast.error("Existem atendimentos cancelados marcados como pagos.");

      return;
    }

    const noShowAndPaid = appointments.some(
      (appointment) =>
        appointment.status === "NO_SHOW" &&
        appointment.paymentStatus === "PAID",
    );

    if (noShowAndPaid) {
      toast.error("Existem atendimentos não comparecidos marcados como pagos.");
      return;
    }

    setCashClosingModalOpen(true);
  }

  const router = useRouter();

  // function handleConfirmCashClosing() {
  //   const cashClosing: CashClosing = {
  //     id: crypto.randomUUID(),

  //     date: new Date().toISOString(),

  //     closedAt: new Date().toISOString(),

  //     status: CashClosingStatus.CLOSED,

  //     summary: {
  //       expectedAmount: financialSummary.totalExpected,
  //       receivedAmount: financialSummary.totalReceived,
  //       pendingAmount: financialSummary.totalPending,
  //       appointmentCount: financialSummary.totalAppointments,
  //     },

  //     appointmentIds: appointments.map((appointment) => appointment.id),

  //     transactions: appointments.map((appointment) => ({
  //       appointmentId: appointment.id,
  //       clientName: appointment.clientName,
  //       serviceNames: appointment.serviceNames,
  //       amount: appointment.totalAmount,
  //       paymentStatus: appointment.paymentStatus,
  //       paymentMethod: appointment.paymentMethod ?? null,
  //       appointmentStatus: appointment.status,
  //       occurredAt: appointment.startsAt,
  //       status: appointment.status,
  //     })),
  //   };

  //   const existingClosings: CashClosing[] = JSON.parse(
  //     localStorage.getItem("cashClosings") ?? "[]",
  //   );

  //   existingClosings.push(cashClosing);

  //   localStorage.setItem("cashClosings", JSON.stringify(existingClosings));

  //   setCashClosingModalOpen(false);

  //   router.push("/admin/financeiro/faturamento");
  // }

  async function handleConfirmCashClosing() {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    try {
      const res = await fetch("/api/admin/cash-closings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startsAt: startOfToday.toISOString(),
          endsAt: now.toISOString(),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(err?.error ?? "Erro ao fechar o caixa.");
        return;
      }
      toast.success("Caixa fechado com sucesso!");
      setCashClosingModalOpen(false);
      router.push("/admin/financeiro/faturamento");
    } catch {
      toast.error("Erro de conexão ao fechar o caixa.");
    }
  }

  return (
    <>
      <div className="space-y-6">
        {/* HEADER */}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Fechamento de Caixa
          </h1>

          <p className="text-sm text-zinc-500">
            Controle operacional diário dos atendimentos realizados.
          </p>
        </div>

        {/* CARDS */}
        <FinancialSummaryCards
          expected={financialSummary.totalExpected}
          received={financialSummary.totalReceived}
          pending={financialSummary.totalPending}
        />

        {/* LISTA */}
        <div className="space-y-4 lg:mb-0 mb-20">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-primary">
                Agendamentos de hoje
              </h2>

              <p className="text-md mt-2 text-zinc-500">
                Atualize manualmente os status financeiros dos atendimentos.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div
              className="
                rounded-2xl
                border
                bg-white
                p-6
                text-sm
                text-zinc-500
              "
            >
              Carregando atendimentos...
            </div>
          ) : appointments.length === 0 ? (
            <div
              className="
                rounded-2xl
                border
                bg-white
                p-6
                text-sm
                text-zinc-500
              "
            >
              Nenhum atendimento encontrado para hoje.
            </div>
          ) : (
            appointments.map((appointment) => (
              <AppointmentCashClosingCard
                key={appointment.id}
                appointment={appointment}
                disabledFinancial={appointment.status !== "COMPLETED"}
                disabledPaymentMethod={appointment.paymentStatus !== "PAID"}
                onChangeAttendanceStatus={handleAttendanceStatusChange}
                onChangePaymentStatus={handlePaymentStatusChange}
                onChangePaymentMethod={handlePaymentMethodChange}
              />
            ))
          )}
        </div>
      </div>

      <div className="lg:flex justify-end hidden">
        <div className="mt-5">
          <Button
            size="lg"
            className="p-6 flex items-center gap-2 cursor-pointer rounded-full"
            onClick={() => handleOpenCashClosingModal()}
          >
            <Boxes className="size-6" />
            <p className="text-xl ">Fechar Caixa</p>
          </Button>
        </div>
      </div>

      {/* FOOTER MOBILE */}
      <div
        className="
          fixed
          bottom-0
          left-0
          right-0
          z-40
          border-t
          bg-white/95
          p-4
          backdrop-blur
          lg:hidden
        "
      >
        <div className="flex flex-col items-center justify-between gap-4">
          <Button
            size="lg"
            className="p-6 flex items-center gap-2 cursor-pointer rounded-full"
            onClick={() => handleOpenCashClosingModal()}
          >
            <Boxes className="size-6" />
            <p className="text-xl ">Fechar Caixa</p>
          </Button>
        </div>
      </div>

      {/* MODAL Confirmar Pago para Pendente */}
      {modalAberto && (
        <div
          className="
            fixed
            inset-0
            z-50
            flex
            items-center
            justify-center
            bg-black/40
            p-4
          "
        >
          <div
            className="
              w-full
              max-w-md
              rounded-3xl
              border
              bg-white
              p-6
              shadow-2xl
            "
          >
            <h2 className="text-xl font-semibold text-zinc-900">
              Confirmar alteração
            </h2>

            <p className="mt-2 text-sm text-zinc-600">
              Tem certeza que deseja marcar este atendimento como pendente?
            </p>

            <p className="mt-2 text-sm text-zinc-500">
              Essa alteração pode impactar o fechamento financeiro do dia.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={closeModal}
                className="
                  rounded-xl
                  border
                  px-4
                  py-2
                  text-sm
                  font-medium
                  hover:bg-zinc-50
                "
              >
                Cancelar
              </button>

              <button
                onClick={confirmPendingChange}
                className="
                  rounded-xl
                  bg-primary
                  px-4
                  py-2
                  text-sm
                  font-medium
                  text-primary-foreground
                  hover:bg-primary/90
                "
              >
                Confirmar alteração
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL FECHAMENTO DE CAIXA */}
      <CashClosingModal
        open={cashClosingModalOpen}
        onClose={() => setCashClosingModalOpen(false)}
        summary={financialSummary}
        onConfirm={handleConfirmCashClosing}
      />
    </>
  );
}
