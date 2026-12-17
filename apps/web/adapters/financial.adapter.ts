import type {
  Appointment,
  Client,
  FinancialFilters,
  FinancialSummary,
  FinancialTransaction,
} from "@/types";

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

    const transactionDate = transaction.occurredAt.slice(0, 10);

    if (filters.startDate && transactionDate < filters.startDate) return false;
    if (filters.endDate && transactionDate > filters.endDate) return false;
    if (filters.paymentStatus && transaction.paymentStatus !== filters.paymentStatus) {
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
