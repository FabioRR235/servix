import { CashClosingStatus, type CashClosing } from "@/types";

const today = new Date();

const formatDate = (date: Date) => date.toISOString().split("T")[0];

const formatDateTime = (date: Date) => {
  const d = new Date(date);

  d.setHours(18, 30, 0, 0);

  return d.toISOString();
};

const addDays = (days: number) => {
  const date = new Date(today);

  date.setDate(date.getDate() + days);

  return date;
};

const recentClosings = Array.from({ length: 8 }, (_, index): CashClosing => {
  // Hoje, ontem, anteontem...
  const date = addDays(-index);

  return {
    id: `cash-${index + 1}`,

    date: formatDate(date),

    closedAt: formatDateTime(date),

    status: CashClosingStatus.CLOSED,

    summary: {
      expectedAmount: 300 + index * 20,
      receivedAmount: 220 + index * 15,
      pendingAmount: 80 + index * 5,
      appointmentCount: 4,
    },

    appointmentIds: [
      `appointment-${index}-1`,
      `appointment-${index}-2`,
      `appointment-${index}-3`,
      `appointment-${index}-4`,
    ],

    transactions: [
      {
        appointmentId: `appointment-${index}-1`,
        clientName: "Maria Silva",
        serviceNames: ["Corte"],
        amount: 40,
        paymentStatus: "PAID",
        paymentMethod: "PIX",
        appointmentStatus: "COMPLETED",
        status: "COMPLETED",
        occurredAt: `${formatDate(date)}T09:00:00`,
      },
      {
        appointmentId: `appointment-${index}-2`,
        clientName: "João Santos",
        serviceNames: ["Escova"],
        amount: 60,
        paymentStatus: "PENDING",
        paymentMethod: "ON_CREDIT",
        appointmentStatus: "COMPLETED",
        status: "COMPLETED",
        occurredAt: `${formatDate(date)}T11:00:00`,
      },
      {
        appointmentId: `appointment-${index}-3`,
        clientName: "Ana Oliveira",
        serviceNames: ["Tintura"],
        amount: 120,
        paymentStatus: "PAID",
        paymentMethod: "CREDIT_CARD",
        appointmentStatus: "COMPLETED",
        status: "COMPLETED",
        occurredAt: `${formatDate(date)}T14:00:00`,
      },
      {
        appointmentId: `appointment-${index}-4`,
        clientName: "Carlos Souza",
        serviceNames: ["Luzes"],
        amount: 90,
        paymentStatus: "PAID",
        paymentMethod: "DEBIT_CARD",
        appointmentStatus: "COMPLETED",
        status: "COMPLETED",
        occurredAt: `${formatDate(date)}T16:00:00`,
      },
    ],
  };
});

export const cashClosingsMock: CashClosing[] = [
  ...recentClosings,

  // 15 dias atrás
  {
    id: "cash-month-1",
    date: formatDate(addDays(-15)),
    closedAt: formatDateTime(addDays(-15)),
    status: CashClosingStatus.CLOSED,

    summary: {
      expectedAmount: 540,
      receivedAmount: 480,
      pendingAmount: 60,
      appointmentCount: 6,
    },

    appointmentIds: ["m1", "m2"],

    transactions: [
      {
        appointmentId: "m1",
        clientName: "Fernanda Lima",
        serviceNames: ["Progressiva"],
        amount: 280,
        paymentStatus: "PAID",
        paymentMethod: "PIX",
        appointmentStatus: "COMPLETED",
        status: "COMPLETED",
        occurredAt: `${formatDate(addDays(-15))}T10:00:00`,
      },
      {
        appointmentId: "m2",
        clientName: "Juliana Rocha",
        serviceNames: ["Coloração"],
        amount: 260,
        paymentStatus: "PENDING",
        paymentMethod: "ON_CREDIT",
        appointmentStatus: "COMPLETED",
        status: "COMPLETED",
        occurredAt: `${formatDate(addDays(-15))}T15:00:00`,
      },
    ],
  },

  // 25 dias atrás
  {
    id: "cash-month-2",
    date: formatDate(addDays(-25)),
    closedAt: formatDateTime(addDays(-25)),
    status: CashClosingStatus.CLOSED,

    summary: {
      expectedAmount: 720,
      receivedAmount: 680,
      pendingAmount: 40,
      appointmentCount: 8,
    },

    appointmentIds: ["m3", "m4"],

    transactions: [
      {
        appointmentId: "m3",
        clientName: "Patrícia Alves",
        serviceNames: ["Luzes"],
        amount: 350,
        paymentStatus: "PAID",
        paymentMethod: "PIX",
        appointmentStatus: "COMPLETED",
        status: "COMPLETED",
        occurredAt: `${formatDate(addDays(-25))}T09:00:00`,
      },
      {
        appointmentId: "m4",
        clientName: "Roberta Costa",
        serviceNames: ["Progressiva"],
        amount: 370,
        paymentStatus: "PAID",
        paymentMethod: "CREDIT_CARD",
        appointmentStatus: "COMPLETED",
        status: "COMPLETED",
        occurredAt: `${formatDate(addDays(-25))}T13:00:00`,
      },
    ],
  },
];
