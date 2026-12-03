// ─── Types ───────────────────────────────────────────────────────────────────

export interface Break {
  id: string;
  start: string;
  end: string;
  label: string;
}

export interface DayConfig {
  active: boolean;
  blocked: boolean;
  open: string;
  close: string;
  breaks: Break[];
}

export interface BlockedDate {
  id: string;
  date: string;
  reason: string;
}

export type WeekConfig = Record<string, DayConfig>;

export type DayStatus = "active" | "inactive" | "blocked";
