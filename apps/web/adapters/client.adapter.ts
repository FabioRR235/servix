import type { Client, LegacyCliente } from "@/types";

export function adaptClient(cliente: LegacyCliente): Client {
  return {
    id: String(cliente.id_cliente),
    name: cliente.nome,
    phone: cliente.telefone,
    email: cliente.email,
    avatarUrl: cliente.avatarUrl,
    noShowCount: cliente.qtd_faltas,
    isFavorite: cliente.favorito,
    hasPendingPayment: cliente.temPendencia,
  };
}

export function adaptClients(clientes: LegacyCliente[]): Client[] {
  return clientes.map(adaptClient);
}

export function toLegacyCliente(client: Client): LegacyCliente {
  return {
    id_cliente: Number(client.id),
    nome: client.name,
    telefone: client.phone,
    email: client.email,
    avatarUrl: client.avatarUrl,
    qtd_faltas: client.noShowCount,
    favorito: client.isFavorite,
    temPendencia: client.hasPendingPayment,
  };
}
