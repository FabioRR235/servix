import {
  adaptAppointments,
  toAppointmentSummary,
} from "@/adapters/appointment.adapter";
import { adaptClients } from "@/adapters/client.adapter";
import { AgendamentosMock } from "@/mocks/agendamentos/agendamentos";
import { clientesMock } from "@/mocks/clientes/clientes";
import type { Appointment, AppointmentSummary } from "@/types";

export async function getAppointments(): Promise<Appointment[]> {
  return adaptAppointments(AgendamentosMock);
}

export async function getAppointmentSummaries(): Promise<AppointmentSummary[]> {
  const appointments = await getAppointments();
  const clients = adaptClients(clientesMock);

  console.log("appointments-service", appointments);
  return appointments.map((appointment) => toAppointmentSummary(appointment, clients));
}

export async function getAppointmentsByClientId(
  clientId: string,
): Promise<Appointment[]> {
  const appointments = await getAppointments();
  return appointments.filter((appointment) => appointment.clientId === clientId);
}
