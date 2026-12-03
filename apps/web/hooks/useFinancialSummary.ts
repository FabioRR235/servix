"use client";

import { useQuery } from "@tanstack/react-query";
import { getFinancialSummary } from "@/services/financial.service";
import type { FinancialFilters } from "@/types";

export function useFinancialSummary(filters: FinancialFilters = {}) {
  return useQuery({
    queryKey: ["financial-summary", filters],
    queryFn: () => getFinancialSummary(filters),
  });
}
