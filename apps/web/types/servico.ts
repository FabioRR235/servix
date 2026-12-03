export type Servico = {
  id: string;
  name: string;
  durationMinutes: number;
  price: number;
  isActive: boolean;
};

export type CreateServicoDTO = {
  name: string;
  durationMinutes: number;
  price: number;
  isActive: boolean;
};

export type UpdateServicoDTO = {
  id: string;
} & Partial<Omit<Servico, "id">>;