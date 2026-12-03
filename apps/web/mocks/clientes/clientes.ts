import { Cliente } from "@/types/cliente";

export const clientesMock: Cliente[] = [
  {
    id_cliente: 1,
    nome: "Maria Silva",
    telefone: "11999999999",
    email: "maria.silva@email.com",
    favorito: true,
    temPendencia: false,
    qtd_faltas: 0,
  },
  {
    id_cliente: 2,
    nome: "João Santos",
    telefone: "11988888888",
    email: "joao.santos@email.com",
    favorito: false,
    temPendencia: true,
    qtd_faltas: 2,
  },
  {
    id_cliente: 3,
    nome: "Ana Oliveira",
    telefone: "11977777777",
    email: "ana.oliveira@email.com",
    favorito: true,
    temPendencia: true,
    qtd_faltas: 1,
  },
];
