import type { Client } from "@/types";

type ApiClient = {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  notes?: string | null;
  totalAppointments?: number;
  hasPendingPayment?: boolean;
};

export async function getClients(): Promise<Client[]> {
  const res = await fetch("/api/admin/clients", { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Erro ao carregar clientes");
  }
  const items = (await res.json()) as ApiClient[];
  return items.map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email ?? undefined,
    hasPendingPayment: Boolean(c.hasPendingPayment),
  }));
}

export async function getClientById(id: string): Promise<Client | null> {
  const clients = await getClients();
  return clients.find((client) => client.id === id) ?? null;
}
