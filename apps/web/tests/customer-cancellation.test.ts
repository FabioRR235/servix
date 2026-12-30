import assert from "node:assert/strict";
import test from "node:test";
import { evaluateCustomerCancellation } from "../lib/cancellation-policy";

function canCustomerAccessAndCancel(params: {
  sessionUserId: string;
  appointmentBusinessId: string;
  urlBusinessId: string;
  appointmentUserId: string;
  status: string;
  startsAt: Date;
  timezone?: string;
  now?: Date;
}) {
  if (params.appointmentBusinessId !== params.urlBusinessId) {
    return { allowed: false, status: 403, code: "WRONG_BUSINESS" };
  }
  if (params.appointmentUserId !== params.sessionUserId) {
    return { allowed: false, status: 403, code: "FORBIDDEN_OWNER" };
  }
  const evaluation = evaluateCustomerCancellation({
    status: params.status,
    startsAt: params.startsAt,
    timezone: params.timezone ?? "America/Sao_Paulo",
    now: params.now,
  });
  return {
    allowed: evaluation.canCancel,
    status: evaluation.canCancel ? 200 : 400,
    code: evaluation.code,
  };
}

test("cliente cancela agendamento futuro (>= 24h) -> permitido", () => {
  const now = new Date("2026-12-29T12:00:00Z");
  const startsAt = new Date("2026-12-31T12:00:00Z");

  const result = evaluateCustomerCancellation({
    status: "CONFIRMED",
    startsAt,
    timezone: "America/Sao_Paulo",
    now,
  });

  assert.equal(result.canCancel, true);
  assert.equal(result.code, "OK");
  assert.equal(result.reason, null);
});

test("cliente tenta cancelar com menos de 24h -> bloqueado", () => {
  const now = new Date("2026-12-29T12:00:00Z");
  const startsAt = new Date("2026-12-30T06:00:00Z");

  const result = evaluateCustomerCancellation({
    status: "PENDING",
    startsAt,
    timezone: "America/Sao_Paulo",
    now,
  });

  assert.equal(result.canCancel, false);
  assert.equal(result.code, "TOO_LATE");
  assert.ok(result.reason);
});

test("agendamento concluído -> bloqueado", () => {
  const now = new Date("2026-12-29T12:00:00Z");
  const startsAt = new Date("2026-12-31T12:00:00Z");

  const result = evaluateCustomerCancellation({
    status: "COMPLETED",
    startsAt,
    timezone: "America/Sao_Paulo",
    now,
  });

  assert.equal(result.canCancel, false);
  assert.equal(result.code, "COMPLETED");
});

test("agendamento já cancelado -> bloqueado", () => {
  const now = new Date("2026-12-29T12:00:00Z");
  const startsAt = new Date("2026-12-31T12:00:00Z");

  const result = evaluateCustomerCancellation({
    status: "CANCELED",
    startsAt,
    timezone: "America/Sao_Paulo",
    now,
  });

  assert.equal(result.canCancel, false);
  assert.equal(result.code, "ALREADY_CANCELED");
});

test("cliente tenta cancelar agendamento de outra pessoa -> 403", () => {
  const now = new Date("2026-12-29T12:00:00Z");
  const startsAt = new Date("2026-12-31T12:00:00Z");

  const result = canCustomerAccessAndCancel({
    sessionUserId: "user-1",
    appointmentUserId: "user-2",
    appointmentBusinessId: "biz-1",
    urlBusinessId: "biz-1",
    status: "CONFIRMED",
    startsAt,
    now,
  });

  assert.equal(result.allowed, false);
  assert.equal(result.status, 403);
});

test("cliente tenta acessar outro estabelecimento -> bloqueado", () => {
  const now = new Date("2026-12-29T12:00:00Z");
  const startsAt = new Date("2026-12-31T12:00:00Z");

  const result = canCustomerAccessAndCancel({
    sessionUserId: "user-1",
    appointmentUserId: "user-1",
    appointmentBusinessId: "biz-2",
    urlBusinessId: "biz-1",
    status: "CONFIRMED",
    startsAt,
    now,
  });

  assert.equal(result.allowed, false);
  assert.equal(result.status, 403);
});
