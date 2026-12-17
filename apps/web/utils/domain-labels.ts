import type { AppointmentStatus, PaymentStatus } from "@/types";

export function getAppointmentStatusLabel(status: AppointmentStatus) {
  const labels: Record<AppointmentStatus, string> = {
    SCHEDULED: "Agendado",
    COMPLETED: "Concluído",
    CANCELLED: "Cancelado",
    NO_SHOW: "Faltou",
  };

  return labels[status];
}

export function getPaymentStatusLabel(status: PaymentStatus) {
  const labels: Record<PaymentStatus, string> = {
    PAID: "Pago",
    PENDING: "Pendente",
    WAIVED: "Dispensado",
  };

  return labels[status];
}
