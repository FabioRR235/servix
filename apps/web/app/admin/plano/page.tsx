"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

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

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Meu Plano</h1>
        <p className="text-sm text-muted-foreground">
          Status atual: <strong>{data.business.subscriptionStatus}</strong> (
          {data.entitlements.effectiveTier})
        </p>
      </div>

      <div className="rounded-lg border p-4 space-y-2 text-sm">
        <p><strong>Status da assinatura:</strong> {data.business.subscriptionStatus}</p>
        {data.business.trialEndsAt && (
          <p>
            <strong>Fim do período de teste:</strong>{" "}
            {new Intl.DateTimeFormat("pt-BR").format(new Date(data.business.trialEndsAt))}
          </p>
        )}
        {data.business.currentPeriodEnd && (
          <p>
            <strong>Renovação / Vencimento:</strong>{" "}
            {new Intl.DateTimeFormat("pt-BR").format(new Date(data.business.currentPeriodEnd))}
          </p>
        )}

        {data.business.subscriptionStatus === "ACTIVE" && !data.business.cancelAtPeriodEnd && (
          <div className="pt-2">
            <Button variant="destructive" onClick={handleCancel} disabled={busy}>
              Cancelar assinatura
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {data.plans.map((plan) => (
          <div key={plan.id} className="rounded-lg border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{plan.name}</h2>
              <span className="font-bold">
                {plan.priceCents > 0
                  ? `R$ ${(plan.priceCents / 100).toFixed(2).replace(".", ",")}/mês`
                  : "Grátis"}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {plan.priceCents > 0
                ? "Assinatura mensal recorrente via Mercado Pago."
                : "Plano básico sem cobrança mensal."}
            </p>
            {plan.priceCents > 0 && (
              <Button
                className="w-full"
                onClick={() => handleSubscribe(plan.id)}
                disabled={busy}
              >
                {busy ? "Redirecionando..." : `Assinar ${plan.name}`}
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
