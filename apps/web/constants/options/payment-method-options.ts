import {
  QrCode,
  Wallet,
  CreditCard
} from "lucide-react";

export const PAYMENT_METHOD_OPTIONS = [
  {
    value: "CREDIT_CARD",
    label: "Crédito",
    icon: CreditCard,
  },
  {
    value: "DEBIT_CARD",
    label: "Débito",
    icon: CreditCard,
  },
  {
    value: "CASH",
    label: "Dinheiro",
    icon: Wallet,
  },
  {
    value: "PIX",
    label: "PIX",
    icon: QrCode,
  },
];