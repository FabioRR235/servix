import { Agendamento } from "@/types";
import { servicosMock } from "../servicos/servicos";

//Todos os pagamentos vem por padrão como pendentes(Fluxo manual do admin)

// 🧠 helper pra gerar data dinâmica
function createDate(offsetDias: number, hora: number, minuto: number = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDias);
  d.setHours(hora, minuto, 0, 0);
  return d.toISOString();

}

export const AgendamentosMock: Agendamento[] = [
  // ================= 🔥 HOJE =================

  {
    id: "1",
    clienteId: "1",
    avaliado: false,
    servicos: [servicosMock.corte],
    data: createDate(0, 9),
    status: "AGENDADO",
    pagamento: "PENDENTE",
  },
  {
    id: "2",
    clienteId: "2",
    avaliado: false,
    servicos: [servicosMock.escova],
    data: createDate(0, 11),
    status: "AGENDADO",
    pagamento: "PENDENTE",
  },
  {
    id: "3",
    clienteId: "3",
    avaliado: false,
    servicos: [servicosMock.corte, servicosMock.escova],
    data: createDate(0, 14),
    status: "AGENDADO",
    pagamento: "PENDENTE",
  },

  // ================= 🚀 AMANHÃ =================
  {
    id: "4",
    clienteId: "1",
    avaliado: false,
    servicos: [servicosMock.luzes],
    data: createDate(1, 10),
    status: "AGENDADO",
    pagamento: "PENDENTE",
  },
  {
    id: "5",
    clienteId: "2",
    avaliado: false,
    servicos: [servicosMock.corte],
    data: createDate(1, 15),
    status: "AGENDADO",
    pagamento: "PENDENTE",
  },

  // ================= 📅 FUTURO (próximos dias) =================
  {
    id: "6",
    clienteId: "3",
    avaliado: false,
    servicos: [servicosMock.escova],
    data: createDate(2, 9),
    status: "AGENDADO",
    pagamento: "PENDENTE",
  },
  {
    id: "7",
    clienteId: "1",
    avaliado: false,
    servicos: [servicosMock.corte, servicosMock.escova],
    data: createDate(2, 13),
    status: "AGENDADO",
    pagamento: "PENDENTE",
  },

  // ================= 🧾 PASSADO (histórico) =================
  {
    id: "8",
    clienteId: "2",
    avaliado: true,
    servicos: [servicosMock.luzes],
    data: createDate(-2, 15),
    status: "CONCLUIDO",
    pagamento: "PAGO",
  },
  {
    id: "9",
    clienteId: "3",
    avaliado: false,
    servicos: [servicosMock.corte],
    data: createDate(-5, 10),
    status: "CONCLUIDO",
    pagamento: "PAGO",
  },
  {
    id: "10",
    clienteId: "1",
    avaliado: true,
    servicos: [servicosMock.escova],
    data: createDate(-7, 11),
    status: "CANCELADO",
    pagamento: "PAGO",
  },
];
