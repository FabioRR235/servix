import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AppointmentStatus, PaymentStatus } from "@/types";
import {
  getAppointmentStatusLabel,
  getPaymentStatusLabel,
} from "@/utils/domain-labels";

const agendamentoConfig: Record<
  AppointmentStatus,
  { label: string; className: string }
> = {
  SCHEDULED: {
    label: getAppointmentStatusLabel("SCHEDULED"),
    className:
      "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  },
  COMPLETED: {
    label: getAppointmentStatusLabel("COMPLETED"),
    className:
      "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  },
  CANCELLED: {
    label: getAppointmentStatusLabel("CANCELLED"),
    className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  },
  NO_SHOW: {
    label: getAppointmentStatusLabel("NO_SHOW"),
    className:
      "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  },
};

const pagamentoConfig: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  PAID: {
    label: getPaymentStatusLabel("PAID"),
    className:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  },
  PENDING: {
    label: getPaymentStatusLabel("PENDING"),
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  },
  WAIVED: {
    label: getPaymentStatusLabel("WAIVED"),
    className:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
};

type StatusBadgeProps =
  | { type: "agendamento"; status: AppointmentStatus; className?: string }
  | { type: "pagamento"; status: PaymentStatus; className?: string };

export function StatusBadge({ type, status, className }: StatusBadgeProps) {
  const config =
    type === "agendamento"
      ? agendamentoConfig[status as AppointmentStatus]
      : pagamentoConfig[status as PaymentStatus];

  return <Badge className={cn(config.className, className)}>{config.label}</Badge>;
}
