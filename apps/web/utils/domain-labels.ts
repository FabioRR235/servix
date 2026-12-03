import type { AppointmentStatus, PaymentStatus } from "@/types";

export function getAppointmentStatusLabel(status: AppointmentStatus) {
  const labels: Record<AppointmentStatus, string> = {
    SCHEDULED: "Agendado",
    COMPLETED: "Concluido",
    CANCELLED: "Cancelado",
    NO_SHOW: "Falta",
  };

  return labels[status];
}

export function getPaymentStatusLabel(status: PaymentStatus) {
  const labels: Record<PaymentStatus, string> = {
    PAID: "Pago",
    PENDING: "Pendente",
  };

  return labels[status];
}
