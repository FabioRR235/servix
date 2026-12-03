import {
  appointmentsToFinancialTransactions,
  filterFinancialTransactions,
  summarizeFinancialTransactions,
} from "@/adapters/financial.adapter";
import { getAppointments } from "@/services/appointments.service";
import { getClients } from "@/services/clients.service";
import type { FinancialFilters, FinancialSummary, FinancialTransaction } from "@/types";

export async function getFinancialTransactions(
  filters: FinancialFilters = {},
): Promise<FinancialTransaction[]> {
  const [appointments, clients] = await Promise.all([
    getAppointments(),
    getClients(),
  ]);
  const transactions = appointmentsToFinancialTransactions(appointments, clients);

  return filterFinancialTransactions(transactions, filters);
}

export async function getFinancialSummary(
  filters: FinancialFilters = {},
): Promise<FinancialSummary> {
  const transactions = await getFinancialTransactions(filters);

  return summarizeFinancialTransactions(transactions);
}
