import { rawDb } from "@/lib/db";
import { EmailTemplateName, renderEmailTemplate } from "@/lib/email-templates";

export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface MailProvider {
  send(input: SendMailInput): Promise<{ id?: string }>;
}

class ResendMailProvider implements MailProvider {
  private readonly apiKey: string;
  private readonly from: string;

  constructor() {
    this.apiKey = process.env.RESEND_API_KEY ?? "";
    this.from = process.env.MAIL_FROM ?? "";
  }

  async send(input: SendMailInput): Promise<{ id?: string }> {
    if (!this.apiKey || !this.from) {
      throw new Error("Resend não configurado (RESEND_API_KEY, MAIL_FROM).");
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Erro ao enviar e-mail via Resend (${res.status}): ${errText}`);
    }

    return (await res.json()) as { id?: string };
  }
}

let cachedMailProvider: MailProvider | null = null;

export function getMailProvider(): MailProvider {
  if (!cachedMailProvider) {
    cachedMailProvider = new ResendMailProvider();
  }
  return cachedMailProvider;
}

export async function enqueueEmail(params: {
  businessId?: string | null;
  to: string;
  template: EmailTemplateName;
  payload: Record<string, unknown>;
}) {
  const rendered = renderEmailTemplate(params.template, params.payload);
  return rawDb.emailOutbox.create({
    data: {
      businessId: params.businessId ?? null,
      to: params.to.trim().toLowerCase(),
      template: params.template,
      subject: rendered.subject,
      payload: params.payload as never,
      status: "PENDING",
    },
  });
}

const MAX_ATTEMPTS = 5;

export async function processEmailOutbox(limit = 25) {
  const provider = getMailProvider();
  const pending = await rawDb.emailOutbox.findMany({
    where: {
      status: "PENDING",
      attempts: { lt: MAX_ATTEMPTS },
    },
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  let sent = 0;
  let failed = 0;

  for (const item of pending) {
    try {
      const rendered = renderEmailTemplate(
        item.template as EmailTemplateName,
        (item.payload ?? {}) as Record<string, unknown>,
      );
      await provider.send({
        to: item.to,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });

      await rawDb.emailOutbox.update({
        where: { id: item.id },
        data: {
          status: "SENT",
          attempts: { increment: 1 },
          sentAt: new Date(),
          lastError: null,
        },
      });
      sent += 1;
    } catch (error) {
      const nextAttempts = item.attempts + 1;
      const message = error instanceof Error ? error.message : "Erro desconhecido";
      await rawDb.emailOutbox.update({
        where: { id: item.id },
        data: {
          attempts: nextAttempts,
          status: nextAttempts >= MAX_ATTEMPTS ? "FAILED" : "PENDING",
          lastError: message.slice(0, 1000),
        },
      });
      failed += 1;
    }
  }

  return { processed: pending.length, sent, failed };
}
