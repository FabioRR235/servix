import { adaptClient } from "@/adapters/client.adapter";
import { adaptAppointment, toAppointmentSummary } from "@/adapters/appointment.adapter";
import type {
  AppointmentSummary,
  LegacyAgendamento,
  LegacyCliente,
} from "@/types";

export type Appointment = AppointmentSummary;

export function mapToAppointment(
  agendamento: LegacyAgendamento,
  clientes: LegacyCliente[],
): Appointment {
  return toAppointmentSummary(
    adaptAppointment(agendamento),
    clientes.map(adaptClient),
  );
}
