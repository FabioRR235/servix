import { AppointmentSummary, CashClosingSummary } from "@/types";



export function calculateFinancialSummary(
  appointments: AppointmentSummary[],
): CashClosingSummary {
  return appointments.reduce(
    (acc, appointment) => {
      const ignored =
        appointment.status === "CANCELLED" || appointment.status === "NO_SHOW";

      acc.totalAppointments++;

      if (appointment.status === "COMPLETED") {
        acc.completed++;
      }

      if (appointment.status === "CANCELLED") {
        acc.cancelled++;
      }

      if (appointment.status === "NO_SHOW") {
        acc.noShow++;
      }

      if (!ignored) {
        if (appointment.paymentStatus !== "WAIVED") {
          acc.totalExpected += appointment.totalAmount;
        }

        if (
          appointment.status === "COMPLETED" &&
          appointment.paymentStatus === "PAID"
        ) {
          acc.paid++;
          acc.totalReceived += appointment.totalAmount;

          if (appointment.paymentMethod === "PIX") {
            acc.pix++;
            acc.pixAmount += appointment.totalAmount;
          } else if (appointment.paymentMethod === "CASH") {
            acc.cash++;
            acc.cashAmount += appointment.totalAmount;
          } else if (appointment.paymentMethod === "DEBIT_CARD") {
            acc.debit++;
            acc.debitAmount += appointment.totalAmount;
          } else if (appointment.paymentMethod === "CREDIT_CARD") {
            acc.credit++;
            acc.creditAmount += appointment.totalAmount;
          }
        }

        if (
          appointment.status === "COMPLETED" &&
          appointment.paymentStatus === "PENDING"
        ) {
          acc.pending++;
          acc.totalPending += appointment.totalAmount;
        }
      }

      return acc;
    },
    {
      totalAppointments: 0,

      completed: 0,
      cancelled: 0,
      noShow: 0,

      paid: 0,
      pending: 0,

      totalExpected: 0,
      totalReceived: 0,
      totalPending: 0,

      pix: 0,
      cash: 0,
      debit: 0,
      credit: 0,

      pixAmount: 0,
      cashAmount: 0,
      debitAmount: 0,
      creditAmount: 0,
    },
  );
}