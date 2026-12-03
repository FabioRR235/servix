import { CircleDollarSign, Clock3 } from "lucide-react";

export const PAYMENT_STATUS_OPTIONS = [
  {
    value: "PENDING",
    label: "Pendente",
    icon: Clock3,

    badgeClass: "border-amber-200 bg-amber-50 text-amber-700",

    selectClass: "border-amber-200 bg-amber-50 text-amber-700",
  },

  {
    value: "PAID",
    label: "Pago",
    icon: CircleDollarSign,

    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",

    selectClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
] as const;