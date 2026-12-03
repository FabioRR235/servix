import type { CashClosing } from "@/types";

const STORAGE_KEY = "beluxis_cash_closings";

export function getCashClosings(): CashClosing[] {
  const data = localStorage.getItem(STORAGE_KEY);

  if (!data) {
    return [];
  }

  return JSON.parse(data);
}

export function saveCashClosing(cashClosing: CashClosing) {
  const current = getCashClosings();

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([cashClosing, ...current]),
  );
}

