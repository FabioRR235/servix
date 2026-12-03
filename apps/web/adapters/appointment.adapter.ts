import type {
  Appointment,
  AppointmentStatus,
  AppointmentSummary,
  Client,
  LegacyAgendamento,
  PaymentStatus,
} from "@/types";

const appointmentStatusMap: Record<
  LegacyAgendamento["status"],
  AppointmentStatus
> = {
  AGENDADO: "SCHEDULED",
  CONCLUIDO: "COMPLETED",
  CANCELADO: "CANCELLED",
};

const paymentStatusMap: Record<LegacyAgendamento["pagamento"], PaymentStatus> = {
  PAGO: "PAID",
  PENDENTE: "PENDING",
};

export function adaptAppointment(agendamento: LegacyAgendamento): Appointment {
  return {
    id: agendamento.id,
    clientId: agendamento.clienteId,
    services: agendamento.servicos ?? [],
    startsAt: agendamento.data,
    status: appointmentStatusMap[agendamento.status],
    paymentStatus: paymentStatusMap[agendamento.pagamento],
    isReviewed: agendamento.avaliado,
  };
}

export function adaptAppointments(agendamentos: LegacyAgendamento[]): Appointment[] {
  return agendamentos.map(adaptAppointment);
}

export function toAppointmentSummary(
  appointment: Appointment,
  clients: Client[],
): AppointmentSummary {
  const client = clients.find((item) => item.id === appointment.clientId);
  const start = new Date(appointment.startsAt);
  const durationMinutes = appointment.services.reduce(
    (total, service) => total + service.durationMinutes,
    0,
  );
  const end = new Date(start);
  end.setMinutes(start.getMinutes() + durationMinutes);

  return {
    id: appointment.id,
    clientId: appointment.clientId,
    clientName: client?.name ?? "Cliente",
    serviceNames: appointment.services.map((service) => service.name),
    startsAt: appointment.startsAt,
    endsAt: end.toISOString(),
    durationMinutes: durationMinutes || 60,
    status: appointment.status,
    paymentStatus: appointment.paymentStatus,
    totalAmount: appointment.services.reduce(
      (total, service) => total + service.price,
      0,
    ),
    rating: appointment.isReviewed ? 5 : undefined,
  };
}
