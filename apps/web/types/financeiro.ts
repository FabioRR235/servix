import type { AppointmentStatus } from "./agendamento";
import type { PaymentMethod, PaymentStatus } from "./pagamento";

export enum CashClosingStatus {
  OPEN = "OPEN",
  CLOSED = "CLOSED",
}

export interface CashClosingTransaction {
  appointmentId: string;
  clientName: string;
  serviceNames: string[];
  amount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  appointmentStatus: AppointmentStatus;
  occurredAt: string;
  status: AppointmentStatus;
}

export interface CashClosing {
  id: string;
  date: string;
  closedAt?: string;
  status: CashClosingStatus;

  summary: {
    expectedAmount: number;
    receivedAmount: number;
    pendingAmount: number;
    appointmentCount: number;
  };

  appointmentIds: string[];

  transactions: CashClosingTransaction[];
}

export type FinancialTransactionType = "APPOINTMENT_REVENUE";

export type FinancialTransaction = {
  id: string;
  appointmentId: string;
  clientId: string;
  clientName: string;
  serviceNames: string[];
  type: FinancialTransactionType;
  appointmentStatus: AppointmentStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  amount: number;
  occurredAt: string;
  businessDate?: string;
  cashClosingId?: string;
  paidAt?: string;
};

export type FinancialSummary = {
  expectedAmount: number;
  receivedAmount: number;
  pendingAmount: number;
  transactionCount: number;
  paidCount: number;
  pendingCount: number;
};

export type FinancialFilters = {
  startDate?: string;
  endDate?: string;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  clientId?: string;
};

export type FinancialTransactionDTO = FinancialTransaction;
