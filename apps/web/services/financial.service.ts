import {
  cashClosingsToFinancialTransactions,
  filterFinancialTransactions,
  summarizeFinancialTransactions,
  type CashClosingApiRecord,
} from "@/adapters/financial.adapter";
import type { FinancialFilters, FinancialSummary, FinancialTransaction } from "@/types";

async function fetchClosedCashClosings(): Promise<CashClosingApiRecord[]> {
  const res = await fetch("/api/admin/cash-closings", {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    return [];
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function getFinancialTransactions(
  filters: FinancialFilters = {},
): Promise<FinancialTransaction[]> {
  const closings = await fetchClosedCashClosings();
  const transactions = cashClosingsToFinancialTransactions(closings);

  return filterFinancialTransactions(transactions, filters);
}

export async function getFinancialSummary(
  filters: FinancialFilters = {},
): Promise<FinancialSummary> {
  const transactions = await getFinancialTransactions(filters);

  return summarizeFinancialTransactions(transactions);
}
