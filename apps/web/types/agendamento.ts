import type { PaymentMethod, PaymentStatus } from "./pagamento";
import type { Servico } from "./servico";

export type AppointmentStatus =
  | "SCHEDULED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type Appointment = {
  id: string;
  clientId: string;
  services: Servico[];
  startsAt: string;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod | null;
  isReviewed: boolean;
};

export type AppointmentSummary = {
  id: string;
  clientId: string;
  clientName: string;
  serviceNames: string[];
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod | null;
  totalAmount: number;
  rating?: number;
};

export type CreateAppointmentDTO = Omit<Appointment, "id" | "isReviewed">;

export type UpdateAppointmentDTO = {
  id: string;
} & Partial<Omit<Appointment, "id">>;

export type LegacyAgendamento = {
  id: string;
  clienteId: string;
  servicos?: Servico[];
  data: string;
  status: "AGENDADO" | "CONCLUIDO" | "CANCELADO";
  pagamento: "PAGO" | "PENDENTE";
  avaliado: boolean;
};

export type Agendamento = LegacyAgendamento;
