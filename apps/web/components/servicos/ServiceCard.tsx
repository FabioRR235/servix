import { Banknote, Clock, Pencil, Power, Scissors } from "lucide-react";

import { Switch } from "@/components/ui/switch";
import { Servico } from "@/types";

type Props = {
  servico: Servico;
  onEdit: (servico: Servico) => void;
  onToggleActive: (servico: Servico, value: boolean) => void;
};

export function ServiceCard({ servico, onEdit, onToggleActive }: Props) {
  function formatarDuracao(minutos: number) {
    const horas = Math.floor(minutos / 60);
    const minutosRestantes = minutos % 60;

    if (horas > 0 && minutosRestantes > 0) {
      return `${horas}h ${minutosRestantes}min`;
    }

    if (horas > 0) return `${horas}h`;

    return `${minutosRestantes}min`;
  }

  function formatarValor(valor: number) {
    return valor.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  return (
    <article
      className={`rounded-3xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        servico.isActive ? "border-emerald-100" : "border-zinc-200 opacity-80"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${
              servico.isActive
                ? "bg-primary/10 text-primary"
                : "bg-zinc-100 text-zinc-500"
            }`}
          >
            <Scissors className="size-6" />
          </div>

          <div>
            <h3 className="text-lg font-bold leading-tight text-foreground">
              {servico.name}
            </h3>

            <span
              className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                servico.isActive
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-zinc-100 text-zinc-600"
              }`}
            >
              <Power className="size-3.5" />
              {servico.isActive ? "Ativo" : "Inativo"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onEdit(servico)}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 transition hover:bg-primary hover:text-white"
          aria-label="Editar serviço"
        >
          <Pencil className="size-5" />
        </button>
      </div>

      <div className="mt-5 grid gap-3">
        <div className="flex items-center justify-between rounded-2xl bg-muted/40 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Clock className="size-5 text-primary" />
            Duração
          </div>

          <strong className="text-base text-foreground">
            {formatarDuracao(servico.durationMinutes)}
          </strong>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-muted/40 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Banknote className="size-5 text-primary" />
            Valor
          </div>

          <strong className="text-base text-primary">
            {formatarValor(servico.price)}
          </strong>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t pt-4">
        <div>
          <p className="text-sm font-semibold text-foreground">
            Disponibilidade
          </p>
          <p className="text-xs text-muted-foreground">
            Controla se o serviço aparece para agendamento.
          </p>
        </div>

        <Switch
          checked={servico.isActive}
          onCheckedChange={(value) => onToggleActive(servico, value)}
          className="cursor-pointer"
        />
      </div>
    </article>
  );
}