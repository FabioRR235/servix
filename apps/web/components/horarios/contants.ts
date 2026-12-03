import type { WeekConfig } from "../../types/index";

// ─── Days ────────────────────────────────────────────────────────────────────

export const DAYS = [
  { key: "seg", label: "Segunda-feira", short: "Seg" },
  { key: "ter", label: "Terça-feira",   short: "Ter" },
  { key: "qua", label: "Quarta-feira",  short: "Qua" },
  { key: "qui", label: "Quinta-feira",  short: "Qui" },
  { key: "sex", label: "Sexta-feira",   short: "Sex" },
  { key: "sab", label: "Sábado",        short: "Sáb" },
  { key: "dom", label: "Domingo",       short: "Dom" },
] as const;

// ─── Interval options ────────────────────────────────────────────────────────

export const INTERVAL_OPTIONS = [
  { value: 15,  label: "15 min"   },
  { value: 30,  label: "30 min"   },
  { value: 45,  label: "45 min"   },
  { value: 60,  label: "1 hora"   },
  { value: 90,  label: "1h 30min" },
  { value: 120, label: "2 horas"  },
] as const;

// ─── Preset breaks ───────────────────────────────────────────────────────────

export const PRESET_BREAKS = [
  { label: "Almoço", start: "12:00", end: "13:00" },
  { label: "Lanche", start: "15:00", end: "15:30" },
  { label: "Pausa",  start: "10:00", end: "10:15" },
] as const;

// ─── Default week config ─────────────────────────────────────────────────────

export const DEFAULT_CONFIG: WeekConfig = {
  seg: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [{ id: "b1", start: "12:00", end: "13:00", label: "Almoço" }],
  },
  ter: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [{ id: "b2", start: "12:00", end: "13:00", label: "Almoço" }],
  },
  qua: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [{ id: "b3", start: "12:00", end: "13:00", label: "Almoço" }],
  },
  qui: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [{ id: "b4", start: "12:00", end: "13:00", label: "Almoço" }],
  },
  sex: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [{ id: "b5", start: "12:00", end: "13:00", label: "Almoço" }],
  },
  sab: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "16:00",
    breaks: [{ id: "b", start: "14:00", end: "15:00", label: "Almoço" }],
  },
  dom: {
    active: false,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [],
  },
};