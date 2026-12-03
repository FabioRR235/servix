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
        p-4
        transition-all
        hover:shadow-sm
      "
    >
      <div className="flex items-center gap-3">
        <div
          className="
            flex
            h-11
            w-11
            shrink-0
            items-center
            justify-center
            rounded-xl
            bg-muted
          "
        >
          <Icon className={iconClassName} size={18} />
        </div>

        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>

          <p className={`text-xl font-bold ${valueClassName ?? ""}`}>{value}</p>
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
      <DialogContent className=" w-[95vw] lg:max-w-6xl max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl p-0">
        <div className="overflow-hidden rounded-3xl ">
          {/* HEADER */}
          <div
            className="
              relative
              overflow-hidden
              bg-gradient-to-br
              from-primary
              via-primary
              to-accent
              px-8
              pb-7
              pt-8
              text-primary-foreground
            "
          >
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />

            <DialogHeader className="relative text-left">
              <DialogTitle className="text-2xl font-semibold">
                Confirmar Fechamento
              </DialogTitle>

              <DialogDescription className="text-primary-foreground/80">
                Revise os indicadores antes de finalizar o caixa.
              </DialogDescription>
            </DialogHeader>

            <div className="relative mt-6 flex items-end justify-between gap-6">
              <div>
                <p className="text-xs uppercase tracking-widest opacity-80">
                  Total Recebido
                </p>

                <p className="mt-1 text-5xl font-bold">
                  {formatCurrency(summary.totalReceived)}
                </p>
              </div>

              <div
                className="
                  rounded-2xl
                  border
                  border-white/10
                  bg-white/10
                  px-5
                  py-4
                  backdrop-blur
                "
              >
                <p className="text-xs opacity-80">Atendimentos Processados</p>

                <p className="text-3xl font-bold">
                  {summary.totalAppointments}
                </p>
              </div>
            </div>
          </div>

          {/* BODY */}
          <div className="space-y-8 p-6">
            {/* FINANCEIRO */}
            <section>
              <h3 className="mb-4 text-base font-semibold">
                Resumo Financeiro
              </h3>

              <div className="grid gap-3 md:grid-cols-3">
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
              <h3 className="mb-4 text-base font-semibold">
                Resumo Operacional
              </h3>

              <div className="grid gap-3 grid-cols-1 md:grid-cols-4">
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
              <h3 className="mb-4 text-base font-semibold">
                Métodos de Pagamento
              </h3>

              <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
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

            {/* FOOTER */}
            <div
              className="
                flex
                flex-col-reverse
                gap-3
                border-t
                pt-5
                sm:flex-row
                sm:justify-end
              "
            >
              <Button
                variant="outline"
                size="lg"
                className="p-6 flex items-center gap-2 cursor-pointer rounded-full"
                onClick={onClose}
              >
                <Ban className="size-6" />
                <p className="text-md "> Cancelar</p>
              </Button>

              <Button
                size="lg"
                className="p-6 flex items-center gap-2 cursor-pointer rounded-full"
                onClick={onConfirm}
              >
                <PackageOpen className="size-6" />
                <p className="text-md ">Confirmar Fechamento</p>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
