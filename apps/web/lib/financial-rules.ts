import { toMoneyNumber } from "@/lib/money";

export type FinancialAppointmentLike = {
  status: string;
  paymentStatus: string;
  paymentMethod?: string | null;
  services: Array<{ price: unknown }>;
};

/**
 * Single source of truth for what counts as realized paid revenue across Caixa and Faturamento.
 */
export function isAppointmentPaid(appointment: {
  status: string;
  paymentStatus: string;
}): boolean {
  return (
    appointment.status === "COMPLETED" &&
    appointment.paymentStatus === "PAID"
  );
}

export function isAppointmentPendingPayment(appointment: {
  status: string;
  paymentStatus: string;
}): boolean {
  return (
    appointment.status === "COMPLETED" &&
    appointment.paymentStatus === "PENDING"
  );
}

export function isAppointmentWaived(appointment: {
  status: string;
  paymentStatus: string;
}): boolean {
  return (
    appointment.status === "COMPLETED" &&
    appointment.paymentStatus === "WAIVED"
  );
}

export function getAppointmentTotal(
  services: Array<{ price: unknown }>,
): number {
  return services.reduce((sum, s) => sum + toMoneyNumber(s.price as number), 0);
}

export function calculateFinancialTotals(appointments: FinancialAppointmentLike[]) {
  let expected = 0;
  let received = 0;
  let pending = 0;
  let waived = 0;
  let pixAmount = 0;
  let cashAmount = 0;
  let creditAmount = 0;
  let debitAmount = 0;
  let cardAmount = 0;
  let otherAmount = 0;

  for (const appt of appointments) {
    if (
      appt.status === "CANCELED" ||
      appt.status === "CANCELLED" ||
      appt.status === "NO_SHOW"
    ) {
      continue;
    }

    const total = getAppointmentTotal(appt.services);
    if (appt.paymentStatus !== "WAIVED") {
      expected += total;
    }

    if (isAppointmentPaid(appt)) {
      received += total;
      if (appt.paymentMethod === "PIX") pixAmount += total;
      else if (appt.paymentMethod === "CASH") cashAmount += total;
      else if (appt.paymentMethod === "CREDIT_CARD") {
        creditAmount += total;
        cardAmount += total;
      } else if (appt.paymentMethod === "DEBIT_CARD") {
        debitAmount += total;
        cardAmount += total;
      } else {
        otherAmount += total;
      }
    } else if (isAppointmentPendingPayment(appt)) {
      pending += total;
    } else if (isAppointmentWaived(appt)) {
      waived += total;
    }
  }

  return {
    expected: Math.round(expected * 100) / 100,
    received: Math.round(received * 100) / 100,
    pending: Math.round(pending * 100) / 100,
    waived: Math.round(waived * 100) / 100,
    pixAmount: Math.round(pixAmount * 100) / 100,
    cashAmount: Math.round(cashAmount * 100) / 100,
    creditAmount: Math.round(creditAmount * 100) / 100,
    debitAmount: Math.round(debitAmount * 100) / 100,
    cardAmount: Math.round(cardAmount * 100) / 100,
    otherAmount: Math.round(otherAmount * 100) / 100,
  };
}
