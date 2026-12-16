export type EmailTemplateName =
  | "test_email"
  | "verify_email"
  | "password_reset"
  | "welcome_admin"
  | "new_business_superadmin"
  | "staff_invite"
  | "appointment_confirmation"
  | "appointment_reminder"
  | "appointment_rescheduled"
  | "appointment_canceled"
  | "appointment_review_request"
  | "billing_trial_ending"
  | "billing_payment_failed"
  | "billing_subscription_canceled";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapHtml(title: string, bodyHtml: string, footerNote?: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8" /><title>${escapeHtml(title)}</title></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#f5f5f5; margin:0; padding:24px; color:#111827;">
  <div style="max-width:560px; margin:0 auto; background:#ffffff; border-radius:12px; padding:28px; border:1px solid #e5e7eb;">
    <h1 style="font-size:20px; margin:0 0 16px; color:#850E35;">${escapeHtml(title)}</h1>
    <div style="font-size:15px; line-height:1.6; color:#374151;">${bodyHtml}</div>
    ${
      footerNote
        ? `<hr style="border:none; border-top:1px solid #e5e7eb; margin:24px 0 12px;" /><p style="font-size:12px; color:#6b7280; margin:0;">${footerNote}</p>`
        : ""
    }
  </div>
</body>
</html>`;
}

export function renderEmailTemplate(
  template: EmailTemplateName,
  payload: Record<string, unknown>,
): RenderedEmail {
  switch (template) {
    case "test_email": {
      const subject = "Servix — Teste de envio transacional";
      return {
        subject,
        html: wrapHtml(subject, "<p>Configuração de e-mail via Resend validada com sucesso.</p>"),
        text: "Configuração de e-mail via Resend validada com sucesso.",
      };
    }
    case "appointment_rescheduled": {
      const clientName = escapeHtml(payload.clientName ?? "Cliente");
      const serviceName = escapeHtml(payload.serviceName ?? "Serviço");
      const businessName = escapeHtml(payload.businessName ?? "Servix");
      const newDate = payload.newStartsAt
        ? new Date(String(payload.newStartsAt)).toLocaleString("pt-BR", {
            timeZone: "America/Sao_Paulo",
          })
        : "";
      const subject = `Agendamento remarcado — ${businessName}`;
      return {
        subject,
        html: wrapHtml(
          subject,
          `<p>Olá, <strong>${clientName}</strong>!</p><p>Seu agendamento de <strong>${serviceName}</strong> em <strong>${businessName}</strong> foi remarcado para <strong>${escapeHtml(newDate)}</strong>.</p>`,
        ),
        text: `Olá, ${String(payload.clientName ?? "Cliente")}! Seu agendamento de ${String(payload.serviceName ?? "Serviço")} em ${String(payload.businessName ?? "Servix")} foi remarcado para ${newDate}.`,
      };
    }

    case "verify_email": {
      const name = escapeHtml(payload.name ?? "Olá");
      const verifyUrl = String(payload.verifyUrl ?? "");
      const subject = "Confirme seu e-mail no Servix";
      return {
        subject,
        html: wrapHtml(
          subject,
          `<p>Olá, ${name}!</p><p>Confirme seu e-mail para ativar sua conta:</p><p><a href="${escapeHtml(verifyUrl)}" style="display:inline-block;padding:10px 18px;background:#850E35;color:#fff;text-decoration:none;border-radius:8px;">Confirmar e-mail</a></p>`,
        ),
        text: `Olá, ${String(payload.name ?? "")}! Confirme seu e-mail acessando: ${verifyUrl}`,
      };
    }

    case "password_reset": {
      const name = escapeHtml(payload.name ?? "Olá");
      const resetUrl = String(payload.resetUrl ?? "");
      const subject = "Redefinição de senha no Servix";
      return {
        subject,
        html: wrapHtml(
          subject,
          `<p>Olá, ${name}!</p><p>Recebemos uma solicitação para redefinir sua senha. Clique no botão abaixo para criar uma nova senha (válido por 1 hora):</p><p><a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:10px 18px;background:#850E35;color:#fff;text-decoration:none;border-radius:8px;">Redefinir senha</a></p><p>Se você não solicitou esta alteração, ignore este e-mail.</p>`,
        ),
        text: `Olá, ${String(payload.name ?? "")}! Redefina sua senha acessando: ${resetUrl} (válido por 1 hora). Se você não solicitou, ignore este e-mail.`,
      };
    }

    case "welcome_admin": {
      const name = escapeHtml(payload.name ?? "");
      const businessName = escapeHtml(payload.businessName ?? "seu negócio");
      const subject = `Bem-vindo ao Servix, ${String(payload.businessName ?? "")}!`;
      return {
        subject,
        html: wrapHtml(
          "Bem-vindo ao Servix",
          `<p>Olá, ${name}! O espaço de <strong>${businessName}</strong> já está pronto para receber agendamentos.</p>`,
        ),
        text: `Olá, ${String(payload.name ?? "")}! O espaço de ${String(payload.businessName ?? "seu negócio")} já está pronto no Servix.`,
      };
    }

    case "new_business_superadmin": {
      const businessName = escapeHtml(payload.businessName ?? "");
      const ownerEmail = escapeHtml(payload.ownerEmail ?? "");
      const slug = escapeHtml(payload.slug ?? "");
      const subject = `[Servix] Novo negócio cadastrado: ${String(payload.businessName ?? "")}`;
      return {
        subject,
        html: wrapHtml(
          "Novo negócio cadastrado",
          `<p><strong>Negócio:</strong> ${businessName} (${slug})</p><p><strong>Responsável:</strong> ${ownerEmail}</p>`,
        ),
        text: `Novo negócio cadastrado: ${String(payload.businessName ?? "")} (${String(payload.slug ?? "")}) - ${String(payload.ownerEmail ?? "")}`,
      };
    }

    case "staff_invite": {
      const businessName = escapeHtml(payload.businessName ?? "");
      const inviteUrl = String(payload.inviteUrl ?? "");
      const role = escapeHtml(payload.role ?? "STAFF");
      const subject = `Convite para equipe de ${String(payload.businessName ?? "Servix")}`;
      return {
        subject,
        html: wrapHtml(
          "Você recebeu um convite",
          `<p>Você foi convidado(a) para atuar como <strong>${role}</strong> em <strong>${businessName}</strong>.</p><p><a href="${escapeHtml(inviteUrl)}" style="display:inline-block;padding:10px 18px;background:#850E35;color:#fff;text-decoration:none;border-radius:8px;">Aceitar convite</a></p>`,
        ),
        text: `Você foi convidado(a) para atuar como ${String(payload.role ?? "STAFF")} em ${String(payload.businessName ?? "")}. Acesse: ${inviteUrl}`,
      };
    }

    case "appointment_confirmation": {
      const businessName = escapeHtml(payload.businessName ?? "");
      const dateLabel = escapeHtml(payload.dateLabel ?? "");
      const servicesLabel = escapeHtml(payload.servicesLabel ?? "");
      const magicUrl = payload.magicUrl ? String(payload.magicUrl) : "";
      const subject = `Agendamento confirmado — ${String(payload.businessName ?? "")}`;
      return {
        subject,
        html: wrapHtml(
          "Agendamento confirmado",
          `<p>Seu horário em <strong>${businessName}</strong> está confirmado para <strong>${dateLabel}</strong>.</p><p>Serviços: ${servicesLabel}</p>${
            magicUrl
              ? `<p><a href="${escapeHtml(magicUrl)}" style="color:#850E35;">Ver ou gerenciar meu agendamento</a></p>`
              : ""
          }`,
        ),
        text: `Agendamento confirmado em ${String(payload.businessName ?? "")} para ${String(payload.dateLabel ?? "")}. Serviços: ${String(payload.servicesLabel ?? "")}.${magicUrl ? ` Gerenciar: ${magicUrl}` : ""}`,
      };
    }

    case "appointment_reminder": {
      const businessName = escapeHtml(payload.businessName ?? "");
      const dateLabel = escapeHtml(payload.dateLabel ?? "");
      const optOutUrl = payload.optOutUrl ? String(payload.optOutUrl) : "";
      const subject = `Lembrete de horário — ${String(payload.businessName ?? "")}`;
      return {
        subject,
        html: wrapHtml(
          "Lembrete de agendamento",
          `<p>Passando para lembrar do seu horário em <strong>${businessName}</strong> em <strong>${dateLabel}</strong>.</p>`,
          optOutUrl
            ? `Não deseja receber lembretes? <a href="${escapeHtml(optOutUrl)}">Cancelar lembretes</a>.`
            : undefined,
        ),
        text: `Lembrete: você tem horário em ${String(payload.businessName ?? "")} em ${String(payload.dateLabel ?? "")}.${optOutUrl ? ` Para cancelar lembretes: ${optOutUrl}` : ""}`,
      };
    }

    case "appointment_canceled": {
      const businessName = escapeHtml(payload.businessName ?? "");
      const dateLabel = escapeHtml(payload.dateLabel ?? "");
      const subject = `Agendamento cancelado — ${String(payload.businessName ?? "")}`;
      return {
        subject,
        html: wrapHtml(
          "Agendamento cancelado",
          `<p>Seu agendamento em <strong>${businessName}</strong> para <strong>${dateLabel}</strong> foi cancelado.</p>`,
        ),
        text: `Seu agendamento em ${String(payload.businessName ?? "")} para ${String(payload.dateLabel ?? "")} foi cancelado.`,
      };
    }

    case "appointment_review_request": {
      const businessName = escapeHtml(payload.businessName ?? "");
      const reviewUrl = String(payload.reviewUrl ?? "");
      const subject = `Como foi seu atendimento em ${String(payload.businessName ?? "")}?`;
      return {
        subject,
        html: wrapHtml(
          "Avalie seu atendimento",
          `<p>Conte para <strong>${businessName}</strong> como foi sua experiência:</p><p><a href="${escapeHtml(reviewUrl)}" style="display:inline-block;padding:10px 18px;background:#850E35;color:#fff;text-decoration:none;border-radius:8px;">Avaliar atendimento</a></p>`,
        ),
        text: `Avalie seu atendimento em ${String(payload.businessName ?? "")}: ${reviewUrl}`,
      };
    }

    case "billing_trial_ending": {
      const businessName = escapeHtml(payload.businessName ?? "");
      const daysLeft = escapeHtml(payload.daysLeft ?? "");
      const subject = "Seu período de teste no Servix está acabando";
      return {
        subject,
        html: wrapHtml(
          "Período de teste acabando",
          `<p>O trial de <strong>${businessName}</strong> termina em ${daysLeft} dia(s). Escolha um plano para manter todos os recursos ativos.</p>`,
        ),
        text: `O trial de ${String(payload.businessName ?? "")} termina em ${String(payload.daysLeft ?? "")} dia(s).`,
      };
    }

    case "billing_payment_failed": {
      const businessName = escapeHtml(payload.businessName ?? "");
      const subject = "Pagamento da assinatura Servix recusado";
      return {
        subject,
        html: wrapHtml(
          "Falha no pagamento",
          `<p>Não foi possível cobrar a assinatura de <strong>${businessName}</strong>. Regularize o pagamento para evitar suspensão.</p>`,
        ),
        text: `Falha no pagamento da assinatura de ${String(payload.businessName ?? "")}. Regularize para evitar suspensão.`,
      };
    }

    case "billing_subscription_canceled": {
      const businessName = escapeHtml(payload.businessName ?? "");
      const subject = "Assinatura Servix cancelada";
      return {
        subject,
        html: wrapHtml(
          "Assinatura cancelada",
          `<p>A assinatura de <strong>${businessName}</strong> foi cancelada. Seu acesso permanece ativo até o fim do período já pago.</p>`,
        ),
        text: `A assinatura de ${String(payload.businessName ?? "")} foi cancelada.`,
      };
    }
  }
}
