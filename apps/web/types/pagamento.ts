export type PaymentStatus = "PAID" | "PENDING" | "WAIVED";

export type PaymentMethod =
  | "PIX"
  | "CASH"
  | "CREDIT_CARD"
  | "DEBIT_CARD"
  | "ON_CREDIT";

export enum PaymentTerms {
  IMMEDIATE = "IMMEDIATE",
  ON_CREDIT = "ON_CREDIT",
}

type Payment = {
  id: string;
  appointmentId: string;
  clientId: string;
  amount: number;
  status: PaymentStatus;
  method?: PaymentMethod;
  paidAt?: string;
  createdAt: string;
};

export type CashClosingSummary = {
  totalAppointments: number;

  completed: number;
  cancelled: number;
  noShow: number;

  paid: number;
  pending: number;

  totalExpected: number;
  totalReceived: number;
  totalPending: number;

  pix: number;
  cash: number;
  debit: number;
  credit: number;

  pixAmount: number;
  cashAmount: number;
  debitAmount: number;
  creditAmount: number;
};

export type CreatePaymentDTO = Omit<Payment, "id" | "createdAt">;

export type UpdatePaymentDTO = {
  id: string;
} & Partial<Omit<Payment, "id" | "appointmentId" | "clientId" | "createdAt">>;
