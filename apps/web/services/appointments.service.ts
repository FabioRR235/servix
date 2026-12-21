import type {
  Appointment,
  AppointmentStatus,
  AppointmentSummary,
  PaymentMethod,
  PaymentStatus,
} from "@/types";

type ApiAppointment = {
  id: string;
  clientId: string;
  startsAt: string;
  endsAt: string;
  status: string;
  paymentStatus: string;
  paymentMethod?: string | null;
  client?: { id: string; name: string; phone: string; email?: string | null } | null;
  member?: { id?: string; user?: { name?: string | null } | null } | null;
  services: Array<{
    id: string;
    serviceId: string;
    serviceName: string;
    price: number;
    durationMinutes: number;
  }>;
  review?: { rating: number } | null;
  isActive: boolean;
};

function mapApiStatusToUi(status: string): AppointmentStatus {
  if (status === "COMPLETED") return "COMPLETED";
  if (status === "CANCELED" || status === "CANCELLED") return "CANCELLED";
  if (status === "NO_SHOW") return "NO_SHOW";
  return "SCHEDULED";
}

export function mapUiStatusToApi(status: AppointmentStatus): string {
  if (status === "SCHEDULED") return "CONFIRMED";
  if (status === "CANCELLED") return "CANCELED";
  return status;
}

async function fetchAdminAppointments(): Promise<ApiAppointment[]> {
  const res = await fetch("/api/admin/appointments", { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Erro ao carregar agendamentos");
  }
  return (await res.json()) as ApiAppointment[];
}

export async function getAppointments(): Promise<Appointment[]> {
  const items = await fetchAdminAppointments();
  return items.map((appt) => ({
    id: appt.id,
    clientId: appt.clientId,
    services: appt.services.map((s) => ({
      id: s.serviceId,
      name: s.serviceName,
      price: s.price,
      durationMinutes: s.durationMinutes,
      isActive: true,
    })),
    startsAt: appt.startsAt,
    status: mapApiStatusToUi(appt.status),
    paymentStatus: appt.paymentStatus as PaymentStatus,
    paymentMethod: (appt.paymentMethod as PaymentMethod | null) ?? null,
    isReviewed: Boolean(appt.review),
  }));
}

export async function getAppointmentSummaries(): Promise<AppointmentSummary[]> {
  const items = await fetchAdminAppointments();
  return items.map((appt) => {
    const totalDuration = appt.services.reduce(
      (sum, s) => sum + (s.durationMinutes || 0),
      0,
    );
    const totalAmount = appt.services.reduce((sum, s) => sum + Number(s.price || 0), 0);
    const fallbackDuration = Math.max(
      15,
      Math.round(
        (new Date(appt.endsAt).getTime() - new Date(appt.startsAt).getTime()) /
        60_000,
      ),
    );

    return {
      id: appt.id,
      clientId: appt.clientId,
      clientName: appt.client?.name ?? "Cliente",
      memberName: appt.member?.user?.name ?? undefined,
      serviceNames: appt.services.map((s) => s.serviceName),
      startsAt: appt.startsAt,
      endsAt: appt.endsAt,
      durationMinutes: totalDuration > 0 ? totalDuration : fallbackDuration,
      status: mapApiStatusToUi(appt.status),
      paymentStatus: appt.paymentStatus as PaymentStatus,
      paymentMethod: (appt.paymentMethod as PaymentMethod | null) ?? null,
      totalAmount,
      rating: appt.review?.rating,
      isActive: appt.isActive,

    };
  });
}

export async function getAppointmentsByClientId(
  clientId: string,
): Promise<Appointment[]> {
  const appointments = await getAppointments();
  return appointments.filter((appointment) => appointment.clientId === clientId);
}
