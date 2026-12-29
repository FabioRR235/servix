import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { Button } from "../ui/button";

import { CashClosingSummary } from "@/types";

import {
  Wallet,
  TrendingUp,
  Clock3,
  ClipboardList,
  CheckCircle2,
  XCircle,
  UserX,
  Landmark,
  CreditCard,
  Banknote,
  QrCode,
  PackageOpen,
  Ban,
} from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  summary: CashClosingSummary;
  onConfirm: () => void;
};

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  iconClassName,
  valueClassName,
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  iconClassName?: string;
  valueClassName?: string;
}) {
  return (
    <div
      className="
        rounded-2xl
        border
        bg-card
        p-3
        sm:p-4
        transition-all
        hover:shadow-sm
      "
    >
      <div className="flex items-center gap-2.5 sm:gap-3">
        <div
          className="
            flex
            h-9
            w-9
            sm:h-11
            sm:w-11
            shrink-0
            items-center
            justify-center
            rounded-xl
            bg-muted
          "
        >
          <Icon className={iconClassName} size={18} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted-foreground">{label}</p>

          <p className={`truncate text-base font-bold sm:text-xl ${valueClassName ?? ""}`}>{value}</p>
        </div>
      </div>
    </div>
  );
}

export default function CashClosingModal({
  open,
  onClose,
  summary,
  onConfirm,
}: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-4xl flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:w-[95vw] sm:rounded-3xl lg:max-w-5xl">
        {/* HEADER */}
        <div
          className="
            relative
            shrink-0
            overflow-hidden
            bg-gradient-to-br
            from-primary
            via-primary
            to-accent
            px-4
            pb-4
            pt-5
            text-primary-foreground
            sm:px-8
            sm:pb-6
            sm:pt-7
          "
        >
          <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-3xl sm:h-40 sm:w-40" />

          <DialogHeader className="relative pr-8 text-left">
            <DialogTitle className="text-lg font-semibold sm:text-2xl">
              Confirmar Fechamento
            </DialogTitle>

            <DialogDescription className="text-xs text-primary-foreground/80 sm:text-sm">
              Revise os indicadores antes de finalizar o caixa.
            </DialogDescription>
          </DialogHeader>

          <div className="relative mt-4 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-widest opacity-80 sm:text-xs">
                Total Recebido
              </p>

              <p className="mt-0.5 truncate text-3xl font-bold sm:mt-1 sm:text-5xl">
                {formatCurrency(summary.totalReceived)}
              </p>
            </div>

            <div
              className="
                flex
                items-center
                justify-between
                rounded-xl
                border
                border-white/15
                bg-white/10
                px-3.5
                py-2.5
                backdrop-blur
                sm:block
                sm:rounded-2xl
                sm:px-5
                sm:py-3.5
              "
            >
              <p className="text-xs opacity-85">Atendimentos Processados</p>

              <p className="text-xl font-bold sm:text-3xl">
                {summary.totalAppointments}
              </p>
            </div>
          </div>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:space-y-7 sm:p-6">
          {/* FINANCEIRO */}
          <section>
            <h3 className="mb-3 text-sm font-semibold sm:mb-4 sm:text-base">
              Resumo Financeiro
            </h3>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
              <SummaryCard
                icon={Wallet}
                label="Previsto"
                value={formatCurrency(summary.totalExpected)}
              />

              <SummaryCard
                icon={TrendingUp}
                label="Recebido"
                value={formatCurrency(summary.totalReceived)}
                iconClassName="text-emerald-600"
                valueClassName="text-emerald-600"
              />

              <SummaryCard
                icon={Clock3}
                label="Pendente"
                value={formatCurrency(summary.totalPending)}
                iconClassName="text-amber-600"
                valueClassName="text-amber-600"
              />
            </div>
          </section>

          {/* OPERACIONAL */}
          <section>
            <h3 className="mb-3 text-sm font-semibold sm:mb-4 sm:text-base">
              Resumo Operacional
            </h3>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
              <SummaryCard
                icon={ClipboardList}
                label="Total"
                value={summary.totalAppointments}
              />

              <SummaryCard
                icon={CheckCircle2}
                label="Concluídos"
                value={summary.completed}
                iconClassName="text-emerald-600"
                valueClassName="text-emerald-600"
              />

              <SummaryCard
                icon={XCircle}
                label="Cancelados"
                value={summary.cancelled}
                iconClassName="text-red-600"
                valueClassName="text-red-600"
              />

              <SummaryCard
                icon={UserX}
                label="Não Compareceu"
                value={summary.noShow}
                iconClassName="text-zinc-500"
                valueClassName="text-zinc-500"
              />
            </div>
          </section>

          {/* PAGAMENTOS */}
          <section>
            <h3 className="mb-3 text-sm font-semibold sm:mb-4 sm:text-base">
              Métodos de Pagamento
            </h3>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
              <SummaryCard icon={QrCode} label="PIX" value={summary.pix} />

              <SummaryCard
                icon={Banknote}
                label="Dinheiro"
                value={summary.cash}
              />

              <SummaryCard
                icon={Landmark}
                label="Débito"
                value={summary.debit}
              />

              <SummaryCard
                icon={CreditCard}
                label="Crédito"
                value={summary.credit}
              />
            </div>
          </section>
        </div>

        {/* STICKY FOOTER */}
        <div
          className="
            flex
            shrink-0
            flex-col-reverse
            gap-2.5
            border-t
            bg-background
            px-4
            py-3.5
            sm:flex-row
            sm:justify-end
            sm:gap-3
            sm:px-6
            sm:py-4
          "
        >
          <Button
            variant="outline"
            size="lg"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full sm:w-auto sm:px-6"
            onClick={onClose}
          >
            <Ban className="size-4 sm:size-5" />
            <span>Cancelar</span>
          </Button>

          <Button
            size="lg"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full sm:w-auto sm:px-6"
            onClick={onConfirm}
          >
            <PackageOpen className="size-4 sm:size-5" />
            <span>Confirmar Fechamento</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
