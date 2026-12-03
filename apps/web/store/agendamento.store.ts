import { create } from "zustand"

type AgendamentoState = {
  data: string | null
  horario: string | null
  servicos: string[]
  total: number
  duracao: number

  setData: (data: string) => void
  setHorario: (horario: string) => void
  toggleServico: (servico: string) => void
  setResumo: (total: number, duracao: number) => void
  limparAgendamento: () => void
}

export const useAgendamentoStore = create<AgendamentoState>((set) => ({
  data: null,
  horario: null,
  servicos: [],
  total: 0,
  duracao: 0,

  setData: (data) => set({ data, horario: null }),

  setHorario: (horario) => set({ horario }),

  toggleServico: (servico) =>
    set((state) => ({
      servicos: state.servicos.includes(servico)
        ? state.servicos.filter((s) => s !== servico)
        : [...state.servicos, servico],
    })),

  setResumo: (total, duracao) => set({ total, duracao }),

  limparAgendamento: () =>
    set({
      data: null,
      horario: null,
      servicos: [],
      total: 0,
      duracao: 0,
    }),
}))