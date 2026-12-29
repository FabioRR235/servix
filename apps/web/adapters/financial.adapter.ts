import type {
  Appointment,
  AppointmentStatus,
  Client,
  FinancialFilters,
  FinancialSummary,
  FinancialTransaction,
  PaymentMethod,
  PaymentStatus,
} from "@/types";

export type CashClosingApiItem = {
  id: string;
  appointmentId: string;
  clientName: string;
  serviceNames: string[];
  appointmentStatus: string;
  paymentStatus: string;
  paymentMethod: string | null;
  amount: number;
  startsAt: string;
};

export type CashClosingApiRecord = {
  id: string;
  businessDate: string;
  items: CashClosingApiItem[];
};

function normalizeAppointmentStatus(status: string): AppointmentStatus {
  if (status === "CANCELED") return "CANCELLED";
  return status as AppointmentStatus;
}

export function cashClosingsToFinancialTransactions(
  closings: CashClosingApiRecord[],
): FinancialTransaction[] {
  const seenAppointmentIds = new Set<string>();
  const transactions: FinancialTransaction[] = [];

  for (const closing of closings) {
    for (const item of closing.items) {
      if (seenAppointmentIds.has(item.appointmentId)) {
        continue;
      }
      const normalizedStatus = normalizeAppointmentStatus(item.appointmentStatus);
      if (normalizedStatus === "CANCELLED" || normalizedStatus === "NO_SHOW") {
        continue;
      }

      seenAppointmentIds.add(item.appointmentId);

      transactions.push({
        id: `closing-item-${item.id}`,
        appointmentId: item.appointmentId,
        clientId: "",
        clientName: item.clientName || "Cliente",
        serviceNames: item.serviceNames,
        type: "APPOINTMENT_REVENUE",
        appointmentStatus: normalizedStatus,
        paymentStatus: item.paymentStatus as PaymentStatus,
        paymentMethod: (item.paymentMethod as PaymentMethod | null) ?? undefined,
        amount: Number(item.amount),
        occurredAt: item.startsAt,
        businessDate: closing.businessDate,
        cashClosingId: closing.id,
        paidAt:
          normalizedStatus === "COMPLETED" && item.paymentStatus === "PAID"
            ? item.startsAt
            : undefined,
      });
    }
  }

  return transactions;
}

export function appointmentsToFinancialTransactions(
  appointments: Appointment[],
  clients: Client[],
): FinancialTransaction[] {
  return appointments
    .filter(
      (appointment) =>
        appointment.status !== "CANCELLED" && appointment.status !== "NO_SHOW",
    )
    .map((appointment) => {
      const client = clients.find((item) => item.id === appointment.clientId);
      const amount = appointment.services.reduce(
        (total, service) => total + service.price,
        0,
      );

      return {
        id: `appointment-${appointment.id}`,
        appointmentId: appointment.id,
        clientId: appointment.clientId,
        clientName: client?.name ?? "Cliente",
        serviceNames: appointment.services.map((service) => service.name),
        type: "APPOINTMENT_REVENUE",
        appointmentStatus: appointment.status,
        paymentStatus: appointment.paymentStatus,
        paymentMethod: appointment.paymentMethod ?? undefined,
        amount,
        occurredAt: appointment.startsAt,
        paidAt:
          appointment.status === "COMPLETED" &&
          appointment.paymentStatus === "PAID"
            ? appointment.startsAt
            : undefined,
      };
    });
}

export function filterFinancialTransactions(
  transactions: FinancialTransaction[],
  filters: FinancialFilters = {},
): FinancialTransaction[] {
  return transactions.filter((transaction) => {
    if (
      transaction.appointmentStatus === "CANCELLED" ||
      transaction.appointmentStatus === "NO_SHOW"
    ) {
      return false;
    }

    const transactionDate =
      transaction.businessDate ?? transaction.occurredAt.slice(0, 10);

    if (filters.startDate && transactionDate < filters.startDate) return false;
    if (filters.endDate && transactionDate > filters.endDate) return false;
    if (filters.paymentStatus && transaction.paymentStatus !== filters.paymentStatus) {
      return false;
    }
    if (filters.paymentMethod && transaction.paymentMethod !== filters.paymentMethod) {
      return false;
    }
    if (filters.clientId && transaction.clientId !== filters.clientId) return false;

    return true;
  });
}

export function summarizeFinancialTransactions(
  transactions: FinancialTransaction[],
): FinancialSummary {
  return transactions.reduce<FinancialSummary>(
    (summary, transaction) => {
      if (
        transaction.appointmentStatus === "CANCELLED" ||
        transaction.appointmentStatus === "NO_SHOW"
      ) {
        return summary;
      }

      if (transaction.paymentStatus !== "WAIVED") {
        summary.expectedAmount += transaction.amount;
      }
      summary.transactionCount += 1;

      if (
        transaction.appointmentStatus === "COMPLETED" &&
        transaction.paymentStatus === "PAID"
      ) {
        summary.receivedAmount += transaction.amount;
        summary.paidCount += 1;
      } else if (
        transaction.appointmentStatus === "COMPLETED" &&
        transaction.paymentStatus === "PENDING"
      ) {
        summary.pendingAmount += transaction.amount;
        summary.pendingCount += 1;
      }

      return summary;
    },
    {
      expectedAmount: 0,
      receivedAmount: 0,
      pendingAmount: 0,
      transactionCount: 0,
      paidCount: 0,
      pendingCount: 0,
    },
  );
}
