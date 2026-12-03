export type ServicoMock = {
  id: string;
  name: string;
  durationMinutes: number;
  price: number;
  isActive: boolean;
};

export const servicosMock: Record<string, ServicoMock> = {
  corte: {
    id: "1",
    name: "Corte",
    durationMinutes: 30,
    price: 40,
    isActive: true,
  },
  escova: {
    id: "2",
    name: "Escova",
    durationMinutes: 45,
    price: 60,
    isActive: true,
  },
  luzes: {
    id: "3",
    name: "Luzes",
    durationMinutes: 120,
    price: 150,
    isActive: true,
  },
  tintura: {
    id: "4",
    name: "Tintura",
    durationMinutes: 90,
    price: 120,
    isActive: true,
  },
};