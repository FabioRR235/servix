"use client";

import { useQuery } from "@tanstack/react-query";
import { getFinancialTransactions } from "@/services/financial.service";
import type { FinancialFilters } from "@/types";

export function useFinancialTransactions(filters: FinancialFilters = {}) {
  return useQuery({
    queryKey: ["financial-transactions", filters],
    queryFn: () => getFinancialTransactions(filters),
  });
}
