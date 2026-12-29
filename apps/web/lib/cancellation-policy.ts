export const CUSTOMER_CANCELLATION_MIN_HOURS = 24;

export type CancellationEvaluationCode =
  | "OK"
  | "ALREADY_CANCELED"
  | "COMPLETED"
  | "TOO_LATE";

export type CancellationEvaluation = {
  canCancel: boolean;
  code: CancellationEvaluationCode;
  minHours: number;
  reason: string | null;
};

type EvaluateCustomerCancellationInput = {
  status: string;
  startsAt: Date;
  timezone: string;
  now?: Date;
  minHours?: number;
};

export function evaluateCustomerCancellation({
  status,
  startsAt,
  timezone,
  now = new Date(),
  minHours = CUSTOMER_CANCELLATION_MIN_HOURS,
}: EvaluateCustomerCancellationInput): CancellationEvaluation {
  if (status === "CANCELED") {
    return {
      canCancel: false,
      code: "ALREADY_CANCELED",
      minHours,
      reason: "Este agendamento já foi cancelado.",
    };
  }

  if (status === "COMPLETED") {
    return {
      canCancel: false,
      code: "COMPLETED",
      minHours,
      reason: "Este atendimento já foi concluído e não pode mais ser cancelado.",
    };
  }

  const minMs = minHours * 60 * 60 * 1000;
  const deadline = new Date(startsAt.getTime() - minMs);

  if (now.getTime() >= deadline.getTime()) {
    const deadlineLabel = new Intl.DateTimeFormat("pt-BR", {
      timeZone: timezone || "America/Sao_Paulo",
      dateStyle: "short",
      timeStyle: "short",
    }).format(deadline);

    return {
      canCancel: false,
      code: "TOO_LATE",
      minHours,
      reason: `O cancelamento só é permitido com pelo menos ${minHours} horas de antecedência. O prazo para cancelar este agendamento encerrou em ${deadlineLabel} (horário do estabelecimento).`,
    };
  }

  return {
    canCancel: true,
    code: "OK",
    minHours,
    reason: null,
  };
}
