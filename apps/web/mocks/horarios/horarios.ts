import type { BlockedDate, WeekConfig } from "@/types/horarios";

export const horariosMock: WeekConfig = {
  seg: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [
      { id: "seg-almoco", start: "12:00", end: "13:00", label: "Almoco" },
    ],
  },
  ter: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [
      { id: "ter-almoco", start: "12:00", end: "13:00", label: "Almoco" },
    ],
  },
  qua: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [
      { id: "qua-almoco", start: "12:00", end: "13:00", label: "Almoco" },
    ],
  },
  qui: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [
      { id: "qui-almoco", start: "12:00", end: "13:00", label: "Almoco" },
    ],
  },
  sex: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [
      { id: "sex-almoco", start: "12:00", end: "13:00", label: "Almoco" },
    ],
  },
  sab: {
    active: true,
    blocked: false,
    open: "09:00",
    close: "16:00",
    breaks: [
      { id: "sab-almoco", start: "12:00", end: "13:00", label: "Almoco" },
    ],
  },
  dom: {
    active: false,
    blocked: false,
    open: "09:00",
    close: "18:00",
    breaks: [],
  },
};

export const blockedDatesMock: BlockedDate[] = [];
