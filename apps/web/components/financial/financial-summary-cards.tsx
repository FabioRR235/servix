import { cn } from "@/lib/utils";
import { ReceiptText, CircleDollarSign, Clock3 } from "lucide-react";

type FinancialSummaryCardsProps = {
  expected: number;
  received: number;
  pending: number;
};

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  gradient,
  darkContent = false,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  gradient: string;
  darkContent?: boolean;
}) {
  return (
    <div
      className={`
        relative
        overflow-hidden
        rounded-3xl
        p-5
        text-white
        shadow-sm
         ${gradient}
    ${darkContent ? "text-black" : "text-white"}
      `}
    >
      {/* HEADER */}
      <div className="flex items-start justify-between">
        <div>
          <p
            className={cn(
              "text-sm font-medium",
              darkContent ? "text-black/70" : "text-white/80",
            )}
          >
            {title}
          </p>

          <h2
            className={cn(
              "mt-3 text-4xl font-bold tracking-tight",
              darkContent ? "text-black" : "text-white",
            )}
          >
            {formatCurrency(value)}
          </h2>

          <p
            className={cn(
              "mt-2 text-sm",
              darkContent ? "text-black/70" : "text-white",
            )}
          >
            {description}
          </p>
        </div>

        <div
          className="
            flex
            h-11
            w-11
            items-center
            justify-center
            rounded-xl
            bg-white/15
            backdrop-blur
          "
        >
          <div
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-xl backdrop-blur",
              darkContent ? "bg-black/10 text-black" : "bg-white/15 text-white",
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* ONDA DECORATIVA */}
      <svg
        className="absolute bottom-0 left-0 w-full opacity-25"
        viewBox="0 0 400 60"
        fill="none"
      >
        <path
          d="
            M0 40
            C40 10, 80 10, 120 40
            S200 70, 240 40
            S320 10, 400 40
          "
          stroke="white"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

export function FinancialSummaryCards({
  expected,
  received,
  pending,
}: FinancialSummaryCardsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <SummaryCard
        title="Total previsto"
        value={expected}
        description="Valor dos serviços agendados"
        icon={ReceiptText}
        gradient="bg-gradient-to-br from-rose-700 via-pink-700 to-fuchsia-700"
      />

      <SummaryCard
        title="Total recebido"
        value={received}
        description="Valor já pago pelos clientes"
        icon={CircleDollarSign}
        gradient="bg-gradient-to-br from-emerald-500 via-green-500 to-lime-500"
      />

      <SummaryCard
        title="Total pendente"
        value={pending}
        description="Valor ainda não recebido"
        icon={Clock3}
        gradient="bg-gradient-to-br from-amber-400 via-yellow-400 to-yellow-300 "
        darkContent
      />
    </div>
  );
}
