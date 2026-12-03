// useAgendaMock.ts
import { Agendamento } from "@/types/agendamento";
import { AgendamentosMock } from "./agendamentos/agendamentos";

export function useAgendaMock(): Agendamento[] {
  return AgendamentosMock;
}