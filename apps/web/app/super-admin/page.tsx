"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import {
  Building2,
  CalendarDays,
  CreditCard,
  ExternalLink,
  LogOut,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SubscriptionStatus =
  | "TRIAL"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCELED"
  | "SUSPENDED";

type SuperAdminBusiness = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  mode: "SOLO" | "TEAM";
  isActive: boolean;
  plan: string;
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt: string | null;
  createdAt: string;
  owner: {
    name: string;
    email: string;
    phone: string | null;
  } | null;
  counts: {
    members: number;
    services: number;
    clients: number;
    appointments: number;
  };
};

type SuperAdminSummary = {
  totalBusinesses: number;
  activeBusinesses: number;
  trialBusinesses: number;
  paidBusinesses: number;
  totalUsers: number;
  totalAppointments: number;
};

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  TRIAL: "Trial",
  ACTIVE: "Ativo (Pago)",
  PAST_DUE: "Em atraso",
  CANCELED: "Cancelado",
  SUSPENDED: "Suspenso",
};

const STATUS_STYLES: Record<SubscriptionStatus, string> = {
  TRIAL: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  ACTIVE: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  PAST_DUE: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  CANCELED: "bg-muted text-muted-foreground",
  SUSPENDED: "bg-red-500/15 text-red-700 dark:text-red-300",
};

export default function SuperAdminPage() {
  const [summary, setSummary] = useState<SuperAdminSummary | null>(null);
  const [businesses, setBusinesses] = useState<SuperAdminBusiness[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | SubscriptionStatus>(
    "ALL",
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/super-admin/businesses");
        if (!res.ok) {
          toast.error("Não foi possível carregar os negócios.");
          return;
        }
        const data = await res.json();
        setSummary(data.summary);
        setBusinesses(data.businesses ?? []);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const filteredBusinesses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return businesses.filter((b) => {
      if (statusFilter !== "ALL" && b.subscriptionStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.slug.toLowerCase().includes(q) ||
        b.owner?.name.toLowerCase().includes(q) ||
        b.owner?.email.toLowerCase().includes(q)
      );
    });
  }, [businesses, search, statusFilter]);

  async function updateBusiness(
    id: string,
    payload: {
      isActive?: boolean;
      plan?: string;
      subscriptionStatus?: SubscriptionStatus;
    },
  ) {
    try {
      setUpdatingId(id);
      const res = await fetch(`/api/super-admin/businesses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao atualizar negócio.");
        return;
      }

      setBusinesses((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                isActive: data.isActive,
                plan: data.plan,
                subscriptionStatus: data.subscriptionStatus,
              }
            : item,
        ),
      );
      toast.success("Negócio atualizado!");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">
                Servix • Super Admin
              </h1>
              <p className="text-xs text-muted-foreground">
                Gestão de negócios, uso da plataforma e assinaturas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/adminLogin" })}
              className="cursor-pointer gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <LogOut className="size-4" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {summary && (
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Negócios cadastrados</span>
                <Building2 className="size-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-bold">
                {summary.totalBusinesses}
              </p>
              <p className="text-xs text-muted-foreground">
                {summary.activeBusinesses} ativos na plataforma
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Assinaturas</span>
                <CreditCard className="size-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-bold">{summary.paidBusinesses}</p>
              <p className="text-xs text-muted-foreground">
                {summary.trialBusinesses} em período Trial
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Usuários</span>
                <Users className="size-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-bold">{summary.totalUsers}</p>
              <p className="text-xs text-muted-foreground">
                Admins e membros de equipe
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Agendamentos totais</span>
                <CalendarDays className="size-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-bold">
                {summary.totalAppointments}
              </p>
              <p className="text-xs text-muted-foreground">
                Volume acumulado nos negócios
              </p>
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-border bg-card">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por negócio, slug ou e-mail..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  "ALL",
                  "TRIAL",
                  "ACTIVE",
                  "PAST_DUE",
                  "SUSPENDED",
                  "CANCELED",
                ] as const
              ).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === status
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {status === "ALL" ? "Todos" : STATUS_LABELS[status]}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="p-6 text-sm text-muted-foreground">
              Carregando negócios...
            </p>
          ) : filteredBusinesses.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Nenhum negócio encontrado.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {filteredBusinesses.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex items-start gap-3">
                    {b.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={b.logoUrl}
                        alt={b.name}
                        className="size-12 shrink-0 rounded-xl border border-border object-cover"
                      />
                    ) : (
                      <div
                        className="flex size-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                        style={{ backgroundColor: b.primaryColor }}
                      >
                        {b.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold">{b.name}</h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_STYLES[b.subscriptionStatus]
                          }`}
                        >
                          {STATUS_LABELS[b.subscriptionStatus]}
                        </span>
                        <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {b.mode} • Plano {b.plan}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <Link
                          href={`/b/${b.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          /b/{b.slug}
                          <ExternalLink className="size-3" />
                        </Link>
                        {b.owner && (
                          <span>
                            Admin: {b.owner.name} ({b.owner.email})
                          </span>
                        )}
                        <span>
                          Criado em{" "}
                          {new Date(b.createdAt).toLocaleDateString("pt-BR")}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-3 pt-1 text-xs text-muted-foreground">
                        <span>{b.counts.members} membros</span>
                        <span>{b.counts.services} serviços</span>
                        <span>{b.counts.clients} clientes</span>
                        <span>{b.counts.appointments} agendamentos</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Plano de ${b.name}`}
                      value={b.plan}
                      disabled={updatingId === b.id}
                      onChange={(e) =>
                        void updateBusiness(b.id, { plan: e.target.value })
                      }
                      className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs font-medium"
                    >
                      <option value="TRIAL">Plano TRIAL</option>
                      <option value="STARTER">Plano STARTER</option>
                      <option value="PRO">Plano PRO</option>
                    </select>

                    <select
                      aria-label={`Status assinatura de ${b.name}`}
                      value={b.subscriptionStatus}
                      disabled={updatingId === b.id}
                      onChange={(e) =>
                        void updateBusiness(b.id, {
                          subscriptionStatus: e.target
                            .value as SubscriptionStatus,
                          isActive: e.target.value !== "SUSPENDED" && e.target.value !== "CANCELED",
                        })
                      }
                      className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs font-medium"
                    >
                      <option value="TRIAL">Trial</option>
                      <option value="ACTIVE">Ativo (Pago)</option>
                      <option value="PAST_DUE">Em atraso</option>
                      <option value="SUSPENDED">Suspenso</option>
                      <option value="CANCELED">Cancelado</option>
                    </select>

                    <Button
                      type="button"
                      size="sm"
                      variant={b.isActive ? "outline" : "default"}
                      disabled={updatingId === b.id}
                      onClick={() =>
                        void updateBusiness(b.id, {
                          isActive: !b.isActive,
                          subscriptionStatus: !b.isActive
                            ? "ACTIVE"
                            : "SUSPENDED",
                        })
                      }
                      className="cursor-pointer"
                    >
                      {b.isActive ? "Suspender" : "Reativar"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
