import { cashClosingsMock } from "@/mocks/financeiro/cashClosings";
import type { CashClosing } from "@/types";

const STORAGE_KEY = "cashClosings";

export function getCashClosings(): CashClosing[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored) {
      return JSON.parse(stored);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(cashClosingsMock));

    return cashClosingsMock;
  } catch {
    return cashClosingsMock;
  }
}

export function saveCashClosing(cashClosing: CashClosing) {
  const closings = getCashClosings();

  closings.push(cashClosing);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(closings));
}
