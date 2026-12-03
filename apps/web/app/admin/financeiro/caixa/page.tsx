"use client";

import { useMemo, useState } from "react";

import { FinancialSummaryCards } from "@/components/financial/financial-summary-cards";
import { AppointmentCashClosingCard } from "@/components/financial/appointmentCashClosing";

import { useAppointmentSummaries } from "@/hooks/useAppointments";

import {
  CashClosingStatus,
  type AppointmentStatus,
  type AppointmentSummary,
  type CashClosing,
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
  const today = new Date();

  const currentDate = today.toISOString().split("T")[0];

  const appointmentDate = new Date(date).toISOString().split("T")[0];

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

  const { data = [], isLoading } = useAppointmentSummaries();

  const appointments = useMemo<AppointmentSummary[]>(() => {
    return data
      .filter((appointment) => isToday(appointment.startsAt))
      .map((appointment) => ({
        ...appointment,

        status:
          appointmentOverrides[appointment.id]?.status ?? appointment.status,

        paymentStatus:
          appointmentOverrides[appointment.id]?.paymentStatus ?? "PENDING",

        paymentMethod:
          appointmentOverrides[appointment.id]?.paymentMethod ?? null,
      }));
  }, [data, appointmentOverrides]);

  const financialSummary = useMemo(
    () => calculateFinancialSummary(appointments),
    [appointments],
  );

  function handlePaymentStatusChange(id: string, status: PaymentStatus) {
    const appointment = appointments.find((item) => item.id === id);

    if (!appointment) return;

    /*
    PAGO -> PENDENTE
    EXIGE CONFIRMAÇÃO
  */
    if (appointment.paymentStatus === "PAID" && status === "PENDING") {
      setSelectedAppointmentId(id);

      setModalAberto(true);

      return;
    }

    setAppointmentOverrides((current) => ({
      ...current,

      [id]: {
        ...current[id],

        paymentStatus: status,

        paymentMethod:
          status === "PENDING" ? null : (current[id]?.paymentMethod ?? null),
      },
    }));
  }

  function handleAttendanceStatusChange(id: string, status: AppointmentStatus) {
    setAppointmentOverrides((current) => ({
      ...current,

      [id]: {
        ...current[id],

        status,

        paymentStatus:
          status !== "COMPLETED"
            ? "PENDING"
            : (current[id]?.paymentStatus ?? "PENDING"),

        paymentMethod:
          status !== "COMPLETED" ? null : (current[id]?.paymentMethod ?? null),
      },
    }));
  }

  function handlePaymentMethodChange(id: string, paymentMethod: PaymentMethod) {
    setAppointmentOverrides((current) => ({
      ...current,

      [id]: {
        ...current[id],
        paymentMethod,
      },
    }));
  }

  function confirmPendingChange() {
    if (!selectedAppointmentId) return;

    setAppointmentOverrides((current) => ({
      ...current,

      [selectedAppointmentId]: {
        ...current[selectedAppointmentId],

        paymentStatus: "PENDING",

        paymentMethod: null,
      },
    }));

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

  function handleConfirmCashClosing() {
    const cashClosing: CashClosing = {
      id: crypto.randomUUID(),

      date: new Date().toISOString(),

      closedAt: new Date().toISOString(),

      status: CashClosingStatus.CLOSED,

      summary: {
        expectedAmount: financialSummary.totalExpected,
        receivedAmount: financialSummary.totalReceived,
        pendingAmount: financialSummary.totalPending,
        appointmentCount: financialSummary.totalAppointments,
      },

      appointmentIds: appointments.map((appointment) => appointment.id),

      transactions: appointments.map((appointment) => ({
        appointmentId: appointment.id,
        clientName: appointment.clientName,
        serviceNames: appointment.serviceNames,
        amount: appointment.totalAmount,
        paymentStatus: appointment.paymentStatus,
        paymentMethod: appointment.paymentMethod ?? null,
        appointmentStatus: appointment.status,
        occurredAt: appointment.startsAt,
        status: appointment.status,
      })),
    };

    void fetch("/api/admin/cash-closings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        startsAt: cashClosing.date,
        endsAt: cashClosing.closedAt ?? new Date().toISOString(),
      }),
    }).catch(() => null);

    router.push("/admin/financeiro/faturamento");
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
