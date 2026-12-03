"use client";

import { cn } from "@/lib/utils";
import { useAgendamentoStore } from "@/store/agendamento.store";

interface Horario {
  hora: string;
  disponivel: boolean;
}

interface HorarioSlotProps {
  horarios: Horario[];
}

export function HorarioSlot({ horarios }: HorarioSlotProps) {
  const horarioSelecionado = useAgendamentoStore((s) => s.horario);
  const setHorario = useAgendamentoStore((s) => s.setHorario);

  return (
    <div className="grid grid-cols-3 gap-2">
      {horarios.map(({ hora, disponivel }) => {
        const selecionado = horarioSelecionado === hora;

        return (
          <button
            key={hora}
            disabled={!disponivel}
            onClick={() => setHorario(hora)}
            className={cn(
              "rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
              // disponível e não selecionado
              disponivel &&
                !selecionado &&
                "border-border bg-background text-foreground hover:bg-muted",
              // selecionado
              selecionado &&
                "border-transparent bg-primary text-primary-foreground",
              // indisponível
              !disponivel &&
                "cursor-not-allowed border-border bg-muted text-muted-foreground opacity-50",
            )}
          >
            {hora}
          </button>
        );
      })}
    </div>
  );
}
