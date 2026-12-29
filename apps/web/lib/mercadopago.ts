import { createHmac, timingSafeEqual } from "node:crypto";

const MP_API_BASE = "https://api.mercadopago.com";

function getAccessToken(): string {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) {
    throw new Error("MP_ACCESS_TOKEN não configurado.");
  }
  return token;
}

async function mpFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${MP_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${getAccessToken()}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Mercado Pago API erro (${res.status}): ${body}`);
  }

  return (await res.json()) as T;
}

export type MpPreapproval = {
  id: string;
  status: string;
  external_reference?: string;
  init_point?: string;
  next_payment_date?: string;
  payer_email?: string;
  preapproval_plan_id?: string;
};

export type MpAuthorizedPayment = {
  id: string;
  preapproval_id?: string;
  external_reference?: string;
  status: string;
  transaction_amount?: number;
  date_created?: string;
};

export type MpPreapprovalPlan = {
  id: string;
  reason: string;
  status: string;
  back_url?: string;
  auto_recurring?: {
    frequency: number;
    frequency_type: string;
    transaction_amount: number;
    currency_id: string;
  };
};

export async function createMpPreapprovalPlan(params: {
  reason: string;
  transactionAmount: number;
  backUrl: string;
}): Promise<MpPreapprovalPlan> {
  // Never include free_trial here: Servix controls the 14-day trial internally.
  return mpFetch<MpPreapprovalPlan>("/preapproval_plan", {
    method: "POST",
    body: JSON.stringify({
      reason: params.reason,
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        transaction_amount: params.transactionAmount,
        currency_id: "BRL",
      },
      back_url: params.backUrl,
    }),
  });
}

export async function getMpPreapprovalPlan(id: string): Promise<MpPreapprovalPlan> {
  return mpFetch<MpPreapprovalPlan>(`/preapproval_plan/${encodeURIComponent(id)}`);
}

export async function searchMpPreapprovalPlans(
  offset = 0,
  limit = 50,
): Promise<{ results: MpPreapprovalPlan[] }> {
  return mpFetch<{ results: MpPreapprovalPlan[] }>(
    `/preapproval_plan/search?offset=${offset}&limit=${limit}`,
  );
}

export async function createMpPreapproval(params: {
  reason: string;
  payerEmail: string;
  externalReference: string;
  backUrl: string;
  preapprovalPlanId?: string | null;
  transactionAmount?: number;
}): Promise<MpPreapproval> {
  const body: Record<string, unknown> = {
    reason: params.reason,
    payer_email: params.payerEmail,
    external_reference: params.externalReference,
    back_url: params.backUrl,
  };

  if (params.preapprovalPlanId) {
    body.preapproval_plan_id = params.preapprovalPlanId;
  } else if (params.transactionAmount !== undefined) {
    body.auto_recurring = {
      frequency: 1,
      frequency_type: "months",
      transaction_amount: params.transactionAmount,
      currency_id: "BRL",
    };
  }

  return mpFetch<MpPreapproval>("/preapproval", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getMpPreapproval(id: string): Promise<MpPreapproval> {
  return mpFetch<MpPreapproval>(`/preapproval/${encodeURIComponent(id)}`);
}

export async function cancelMpPreapproval(id: string): Promise<MpPreapproval> {
  return mpFetch<MpPreapproval>(`/preapproval/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ status: "cancelled" }),
  });
}

export async function getMpAuthorizedPayment(id: string): Promise<MpAuthorizedPayment> {
  return mpFetch<MpAuthorizedPayment>(`/authorized_payments/${encodeURIComponent(id)}`);
}

export async function searchMpPreapprovals(offset = 0, limit = 50): Promise<{
  results: MpPreapproval[];
}> {
  return mpFetch<{ results: MpPreapproval[] }>(
    `/preapproval/search?offset=${offset}&limit=${limit}`,
  );
}

/**
 * Verifies Mercado Pago webhook x-signature header against MP_WEBHOOK_SECRET.
 * Format: ts=<timestamp>,v1=<hmac_hex>
 * Manifest: id:<dataId>;request-id:<xRequestId>;ts:<ts>;
 */
export function verifyMercadoPagoSignature(params: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string;
  secret: string;
}): boolean {
  if (!params.xSignature || !params.xRequestId || !params.dataId || !params.secret) {
    return false;
  }

  let ts = "";
  let v1 = "";
  for (const part of params.xSignature.split(",")) {
    const [rawKey, ...rest] = part.split("=");
    const key = rawKey?.trim();
    const val = rest.join("=").trim();
    if (key === "ts") ts = val;
    if (key === "v1") v1 = val;
  }

  if (!ts || !v1) return false;

  const manifest = `id:${params.dataId};request-id:${params.xRequestId};ts:${ts};`;
  const expectedHex = createHmac("sha256", params.secret)
    .update(manifest)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedHex, "hex");
  const receivedBuf = Buffer.from(v1, "hex");
  if (expectedBuf.length !== receivedBuf.length) return false;

  return timingSafeEqual(expectedBuf, receivedBuf);
}
