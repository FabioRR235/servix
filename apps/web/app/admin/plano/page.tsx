"use client";

import { useEffect, useState } from "react";
import { Check, X, Crown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  TRIAL: {
    label: "Período de teste (Trial)",
    className: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  },
  ACTIVE: {
    label: "Ativa",
    className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  PAST_DUE: {
    label: "Pagamento pendente",
    className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  CANCELED: {
    label: "Cancelada",
    className: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
  SUSPENDED: {
    label: "Suspensa",
    className: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
};

function formatLimitCount(value: number, singular: string, plural: string) {
  if (!Number.isFinite(value) || value >= 999999) {
    return `${plural} ilimitados`;
  }
  return `Até ${value} ${value === 1 ? singular : plural}`;
}

type PlanItem = {
  id: string;
  code: string;
  name: string;
  priceCents: number;
  limits: {
    maxProfessionals: number;
    maxMonthlyAppointments: number;
    allowTeam: boolean;
    allowFinancial: boolean;
    allowCustomTheme: boolean;
  };
};

type BillingResponse = {
  business: {
    plan: string;
    planId: string | null;
    subscriptionStatus: string;
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
  };
  entitlements: {
    effectiveTier: string;
    maxProfessionals: number;
    maxMonthlyAppointments: number;
    allowTeam: boolean;
    allowFinancial: boolean;
    allowCustomTheme: boolean;
  };
  plans: PlanItem[];
};

export default function MeuPlanoPage() {
  const [data, setData] = useState<BillingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await fetch("/api/admin/billing");
      if (!res.ok) return;
      setData(await res.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubscribe(planId: string) {
    try {
      setBusy(true);
      const res = await fetch("/api/admin/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const body = await res.json();
      if (!res.ok) {
        toast.error(body.error ?? "Erro ao iniciar assinatura.");
        return;
      }
      if (body.initPoint) {
        window.location.href = body.initPoint;
      } else {
        toast.success("Assinatura iniciada.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    try {
      setBusy(true);
      const res = await fetch("/api/admin/billing/cancel", { method: "POST" });
      const body = await res.json();
      if (!res.ok) {
        toast.error(body.error ?? "Erro ao cancelar assinatura.");
        return;
      }
      toast.success("Assinatura cancelada. Acesso mantido até o fim do período.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-sm text-muted-foreground">Carregando plano...</div>;
  }

  if (!data) {
    return <div className="p-6 text-sm text-destructive">Erro ao carregar dados do plano.</div>;
  }

  const currentPlan =
    data.plans.find(
      (p) =>
        (data.business.planId && p.id === data.business.planId) ||
        p.code === data.business.plan,
    ) ?? null;

  const isTrial = data.business.subscriptionStatus === "TRIAL";
  const statusMeta = STATUS_LABELS[data.business.subscriptionStatus] ?? {
    label: data.business.subscriptionStatus,
    className: "bg-muted text-muted-foreground border-border",
  };

  const currentPlanName = isTrial
    ? "Trial (acesso completo)"
    : currentPlan?.name ??
      (data.business.plan === "FREE"
        ? "Sem plano vinculado"
        : data.business.plan);

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Meu Plano</h1>
        <p className="text-sm text-muted-foreground">
          Acompanhe seu plano atual, status da assinatura e compare os recursos disponíveis.
        </p>
      </div>

      <div className="rounded-xl border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Plano assinado
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Crown className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-bold">{currentPlanName}</h2>
              <Badge variant="outline" className={statusMeta.className}>
                {statusMeta.label}
              </Badge>
            </div>
          </div>

          {data.business.subscriptionStatus === "ACTIVE" &&
            !data.business.cancelAtPeriodEnd && (
              <Button variant="destructive" onClick={handleCancel} disabled={busy}>
                Cancelar assinatura
              </Button>
            )}
        </div>

        <div className="grid gap-3 text-sm sm:grid-cols-2 md:grid-cols-3 pt-2 border-t">
          <div>
            <span className="text-muted-foreground block text-xs">Status</span>
            <span className="font-medium">{statusMeta.label}</span>
          </div>
          {data.business.trialEndsAt && isTrial && (
            <div>
              <span className="text-muted-foreground block text-xs">
                Fim do período de teste
              </span>
              <span className="font-medium">
                {new Intl.DateTimeFormat("pt-BR").format(
                  new Date(data.business.trialEndsAt),
                )}
              </span>
            </div>
          )}
          {data.business.currentPeriodEnd && !isTrial && (
            <div>
              <span className="text-muted-foreground block text-xs">
                {data.business.cancelAtPeriodEnd
                  ? "Acesso garantido até"
                  : "Renovação / Vencimento"}
              </span>
              <span className="font-medium">
                {new Intl.DateTimeFormat("pt-BR").format(
                  new Date(data.business.currentPeriodEnd),
                )}
              </span>
            </div>
          )}
          <div>
            <span className="text-muted-foreground block text-xs">
              Limites ativos
            </span>
            <span className="font-medium">
              {formatLimitCount(
                data.entitlements.maxProfessionals,
                "profissional",
                "profissionais",
              )}{" "}
              ·{" "}
              {formatLimitCount(
                data.entitlements.maxMonthlyAppointments,
                "agendamento/mês",
                "agendamentos/mês",
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Planos disponíveis</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Card do Trial */}
          <div
            className={`flex flex-col rounded-xl border p-5 space-y-4 transition-colors ${
              isTrial
                ? "border-primary ring-1 ring-primary/30 bg-primary/[0.02]"
                : "bg-card"
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">Trial</h3>
                {isTrial && (
                  <Badge className="bg-primary text-primary-foreground">
                    Plano atual
                  </Badge>
                )}
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">14 dias</span>
                <span className="text-sm text-muted-foreground">grátis</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Acesso completo para testar todas as funcionalidades do Servix.
              </p>
            </div>

            <ul className="space-y-2.5 text-sm flex-1 border-t pt-4">
              {[
                "Profissionais ilimitados",
                "Agendamentos ilimitados",
                "Gestão de equipe e convites",
                "Financeiro e fechamento de caixa",
                "Personalização de tema",
              ].map((label) => (
                <li key={label} className="flex items-start gap-2 text-foreground">
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>

            <Button className="w-full" variant="outline" disabled>
              {isTrial ? "Período de teste ativo" : "Incluso no cadastro"}
            </Button>
          </div>

          {data.plans.map((plan) => {
            const isCurrent =
              !isTrial &&
              ((data.business.planId && plan.id === data.business.planId) ||
                plan.code === data.business.plan);

            const features = [
              {
                label: formatLimitCount(
                  plan.limits.maxProfessionals,
                  "profissional",
                  "profissionais",
                ),
                included: plan.limits.maxProfessionals > 0,
              },
              {
                label: formatLimitCount(
                  plan.limits.maxMonthlyAppointments,
                  "agendamento/mês",
                  "agendamentos/mês",
                ),
                included: plan.limits.maxMonthlyAppointments > 0,
              },
              {
                label: "Gestão de equipe e convites",
                included: plan.limits.allowTeam,
              },
              {
                label: "Financeiro e fechamento de caixa",
                included: plan.limits.allowFinancial,
              },
              {
                label: "Personalização de tema",
                included: plan.limits.allowCustomTheme,
              },
            ];

            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-xl border p-5 space-y-4 transition-colors ${
                  isCurrent
                    ? "border-primary ring-1 ring-primary/30 bg-primary/[0.02]"
                    : "bg-card"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold">{plan.name}</h3>
                    {isCurrent && (
                      <Badge className="bg-primary text-primary-foreground">
                        Plano atual
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold">
                      {plan.priceCents > 0
                        ? `R$ ${(plan.priceCents / 100).toFixed(2).replace(".", ",")}`
                        : "Grátis"}
                    </span>
                    {plan.priceCents > 0 && (
                      <span className="text-sm text-muted-foreground">/mês</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Assinatura mensal recorrente via Mercado Pago.
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm flex-1 border-t pt-4">
                  {features.map((feat) => (
                    <li
                      key={feat.label}
                      className={`flex items-start gap-2 ${
                        feat.included
                          ? "text-foreground"
                          : "text-muted-foreground line-through"
                      }`}
                    >
                      {feat.included ? (
                        <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <X className="h-4 w-4 text-muted-foreground/60 shrink-0 mt-0.5" />
                      )}
                      <span>{feat.label}</span>
                    </li>
                  ))}
                </ul>

                {plan.priceCents > 0 && (
                  <Button
                    className="w-full"
                    variant={isCurrent ? "outline" : "default"}
                    onClick={() => handleSubscribe(plan.id)}
                    disabled={
                      busy ||
                      (isCurrent && data.business.subscriptionStatus === "ACTIVE")
                    }
                  >
                    {busy
                      ? "Redirecionando..."
                      : isCurrent && data.business.subscriptionStatus === "ACTIVE"
                        ? "Plano atual"
                        : `Assinar ${plan.name}`}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
