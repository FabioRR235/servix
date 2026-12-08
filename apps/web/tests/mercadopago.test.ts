import { createHmac } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { verifyMercadoPagoSignature } from "../lib/mercadopago";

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
