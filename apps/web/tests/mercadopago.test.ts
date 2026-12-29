import { createHmac } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import {
  createMpPreapproval,
  createMpPreapprovalPlan,
  getMpPreapprovalPlan,
  searchMpPreapprovalPlans,
  verifyMercadoPagoSignature,
} from "../lib/mercadopago";

test("verifyMercadoPagoSignature accepts valid HMAC signature", () => {
  const secret = "test_webhook_secret";
  const dataId = "123456";
  const xRequestId = "req-abc";
  const ts = "1700000000";
  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const v1 = createHmac("sha256", secret).update(manifest).digest("hex");

  assert.equal(
    verifyMercadoPagoSignature({
      xSignature: `ts=${ts},v1=${v1}`,
      xRequestId,
      dataId,
      secret,
    }),
    true,
  );
});

test("verifyMercadoPagoSignature rejects tampered or missing signature", () => {
  assert.equal(
    verifyMercadoPagoSignature({
      xSignature: "ts=1700000000,v1=deadbeef",
      xRequestId: "req-abc",
      dataId: "123456",
      secret: "test_webhook_secret",
    }),
    false,
  );

  assert.equal(
    verifyMercadoPagoSignature({
      xSignature: null,
      xRequestId: "req-abc",
      dataId: "123456",
      secret: "test_webhook_secret",
    }),
    false,
  );
});

test("createMpPreapprovalPlan sends monthly BRL plan without free_trial", async () => {
  const originalFetch = globalThis.fetch;
  const originalToken = process.env.MP_ACCESS_TOKEN;
  process.env.MP_ACCESS_TOKEN = "TEST-token-never-logged";

  let capturedUrl = "";
  let capturedBody: Record<string, unknown> = {};

  globalThis.fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
    return new Response(
      JSON.stringify({
        id: "mp_plan_pro_123",
        reason: "Servix - Pro",
        status: "active",
      }),
      { status: 201, headers: { "Content-Type": "application/json" } },
    );
  };

  try {
    const plan = await createMpPreapprovalPlan({
      reason: "Servix - Pro",
      transactionAmount: 49.9,
      backUrl: "https://example.com/admin/plano?status=retorno",
    });

    assert.equal(plan.id, "mp_plan_pro_123");
    assert.ok(capturedUrl.endsWith("/preapproval_plan"));
    const recurring = capturedBody.auto_recurring as Record<string, unknown>;
    assert.equal(recurring.frequency, 1);
    assert.equal(recurring.frequency_type, "months");
    assert.equal(recurring.transaction_amount, 49.9);
    assert.equal(recurring.currency_id, "BRL");
    assert.equal(recurring.free_trial, undefined);
  } finally {
    globalThis.fetch = originalFetch;
    process.env.MP_ACCESS_TOKEN = originalToken;
  }
});

test("createMpPreapproval uses preapproval_plan_id when provided and falls back otherwise", async () => {
  const originalFetch = globalThis.fetch;
  const originalToken = process.env.MP_ACCESS_TOKEN;
  process.env.MP_ACCESS_TOKEN = "TEST-token";

  const bodies: Array<Record<string, unknown>> = [];
  globalThis.fetch = async (_input, init) => {
    bodies.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
    return new Response(JSON.stringify({ id: "pre_1", status: "pending" }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    await createMpPreapproval({
      reason: "Servix - Team",
      payerEmail: "owner@example.com",
      externalReference: "biz_team_1",
      backUrl: "https://example.com/admin/plano?status=retorno",
      preapprovalPlanId: "mp_plan_team_999",
      transactionAmount: 99.9,
    });

    await createMpPreapproval({
      reason: "Servix - Custom",
      payerEmail: "owner@example.com",
      externalReference: "biz_custom_1",
      backUrl: "https://example.com/admin/plano?status=retorno",
      preapprovalPlanId: null,
      transactionAmount: 79.9,
    });

    assert.equal(bodies[0].preapproval_plan_id, "mp_plan_team_999");
    assert.equal(bodies[0].auto_recurring, undefined);
    assert.equal(bodies[1].preapproval_plan_id, undefined);
    assert.equal(
      (bodies[1].auto_recurring as Record<string, unknown>).transaction_amount,
      79.9,
    );
  } finally {
    globalThis.fetch = originalFetch;
    process.env.MP_ACCESS_TOKEN = originalToken;
  }
});

test("getMpPreapprovalPlan and searchMpPreapprovalPlans return parsed JSON", async () => {
  const originalFetch = globalThis.fetch;
  const originalToken = process.env.MP_ACCESS_TOKEN;
  process.env.MP_ACCESS_TOKEN = "TEST-token";

  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("/preapproval_plan/search")) {
      return new Response(
        JSON.stringify({
          results: [{ id: "mp_plan_1", reason: "Servix - Pro", status: "active" }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(
      JSON.stringify({ id: "mp_plan_1", reason: "Servix - Pro", status: "active" }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  try {
    const list = await searchMpPreapprovalPlans(0, 50);
    assert.equal(list.results.length, 1);
    assert.equal(list.results[0].id, "mp_plan_1");

    const one = await getMpPreapprovalPlan("mp_plan_1");
    assert.equal(one.id, "mp_plan_1");
  } finally {
    globalThis.fetch = originalFetch;
    process.env.MP_ACCESS_TOKEN = originalToken;
  }
});
