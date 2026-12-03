import { adaptClients } from "@/adapters/client.adapter";
import { adaptAppointments } from "@/adapters/appointment.adapter";
import { AgendamentosMock } from "@/mocks/agendamentos/agendamentos";
import { clientesMock } from "@/mocks/clientes/clientes";
import type { Client } from "@/types";

export async function getClients(): Promise<Client[]> {
  const appointments = adaptAppointments(AgendamentosMock);
  const pendingClientIds = new Set(
    appointments
      .filter((appointment) => appointment.paymentStatus === "PENDING")
      .map((appointment) => appointment.clientId),
  );

  return adaptClients(clientesMock).map((client) => ({
    ...client,
    hasPendingPayment: pendingClientIds.has(client.id),
  }));
}

export async function getClientById(id: string): Promise<Client | null> {
  const clients = await getClients();
  return clients.find((client) => client.id === id) ?? null;
}
