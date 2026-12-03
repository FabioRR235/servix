export type Client = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  avatarUrl?: string;
  noShowCount?: number;
  isFavorite?: boolean;
  hasPendingPayment?: boolean;
};

export type CreateClientDTO = Omit<Client, "id" | "hasPendingPayment">;

export type UpdateClientDTO = {
  id: string;
} & Partial<Omit<Client, "id">>;

export type LegacyCliente = {
  id_cliente: number;
  nome: string;
  telefone: string;
  email?: string;
  avatarUrl?: string;
  qtd_faltas?: number;
  favorito?: boolean;
  temPendencia?: boolean;
};

export type Cliente = LegacyCliente;
