"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  LogOut,
  Mail,
  Phone,
  User,
  XCircle,
} from "lucide-react";
import { Avatar } from "@/components/shared/avatar";
import { BottomNav } from "@/components/shared/nav/bottom-nav";
import { Button } from "@/components/ui/button";

type PublicBusinessMeta = {
  name: string;
  logoUrl: string | null;
};

type ProfileAppointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELED" | "NO_SHOW";
  reviewToken: string | null;
  professionalName: string;
  services: Array<{
    serviceName: string;
    price: number;
    durationMinutes: number;
  }>;
};

type ProfileData = {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
  client: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
  } | null;
  appointments: ProfileAppointment[];
};

const STATUS_LABELS: Record<ProfileAppointment["status"], string> = {
  PENDING: "Pendente",
  CONFIRMED: "Confirmado",
  COMPLETED: "Concluído",
  CANCELED: "Cancelado",
  NO_SHOW: "Não compareceu",
};

export default function BusinessPerfilPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  const [business, setBusiness] = useState<PublicBusinessMeta | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState<"TODOS" | "PENDING" | "COMPLETED" | "CANCELED">("TODOS");

  useEffect(() => {
    if (!slug) return;
    let active = true;

    async function load() {
      try {
        setLoading(true);
        const [bizRes, meRes] = await Promise.all([
          fetch(`/api/public/${slug}/services`),
          fetch(`/api/public/${slug}/me`),
        ]);

        if (!active) return;

        if (meRes.status === 401) {
          router.replace(`/b/${slug}/login?callbackUrl=${encodeURIComponent(`/b/${slug}/perfil`)}`);
          return;
        }

        if (bizRes.ok) {
          const bizData = await bizRes.json();
          if (bizData.business) {
            setBusiness({
              name: bizData.business.name,
              logoUrl: bizData.business.logoUrl,
            });
          }
        }

        if (meRes.ok) {
          const meData = await meRes.json();
          setProfile({
            user: meData.user,
            client: meData.client,
            appointments: meData.appointments ?? [],
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [slug, router]);

  const displayName = profile?.client?.name || profile?.user.name || "Cliente";
  const displayEmail = profile?.client?.email || profile?.user.email || "-";
  const displayPhone = profile?.client?.phone || profile?.user.phone || "Não informado";

  const filteredAppointments = useMemo(() => {
    const items = profile?.appointments ?? [];
    if (filtro === "TODOS") return items;
    if (filtro === "PENDING") {
      return items.filter((a) => a.status === "PENDING" || a.status === "CONFIRMED");
    }
    return items.filter((a) => a.status === filtro);
  }, [profile, filtro]);

  const hasPending = (profile?.appointments ?? []).some(
    (a) => a.status === "PENDING" || a.status === "CONFIRMED",
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6">
        <div className="rounded-3xl border bg-card p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar nome={displayName} size="lg" />
              <div>
                <h1 className="text-2xl font-semibold">{displayName}</h1>
                <p className="text-sm text-muted-foreground">
                  {business?.name ? `Área do cliente • ${business.name}` : "Área do cliente"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasPending && (
                <div className="flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-xs font-medium text-amber-800">
                  <Clock3 size={14} />
                  Você possui agendamento pendente
                </div>
              )}
              <Button
                type="button"
                variant="outline"
                className="cursor-pointer"
                onClick={() => signOut({ callbackUrl: `/b/${slug}/login` })}
              >
                <LogOut className="size-4" />
                Sair
              </Button>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <section className="rounded-3xl border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Informações pessoais</h2>

            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-3 rounded-2xl border p-4">
                <User className="size-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Nome</p>
                  <p className="font-medium">{displayName}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border p-4">
                <Phone className="size-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Telefone</p>
                  <p className="font-medium">{displayPhone}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border p-4">
                <Mail className="size-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">E-mail</p>
                  <p className="font-medium">{displayEmail}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Histórico de agendamentos</h2>
            <p className="text-sm text-muted-foreground">
              Acompanhe seus atendimentos neste estabelecimento.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {(
                [
                  { id: "TODOS", label: "Todos" },
                  { id: "PENDING", label: "Pendentes" },
                  { id: "COMPLETED", label: "Concluídos" },
                  { id: "CANCELED", label: "Cancelados" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFiltro(item.id)}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    filtro === item.id
                      ? "bg-primary text-primary-foreground"
                      : "border bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-3">
              {filteredAppointments.length === 0 ? (
                <div className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                  Nenhum agendamento encontrado.
                </div>
              ) : (
                filteredAppointments.map((apt) => {
                  const dateObj = new Date(apt.startsAt);
                  const dateLabel = dateObj.toLocaleDateString("pt-BR");
                  const timeLabel = dateObj.toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  const serviceNames = apt.services.map((s) => s.serviceName).join(", ");

                  return (
                    <div key={apt.id} className="rounded-2xl border p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <CalendarDays className="size-4 text-primary" />
                            <h3 className="font-semibold">{serviceNames || "Serviço"}</h3>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {dateLabel} às {timeLabel}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Profissional: {apt.professionalName}
                          </p>
                        </div>

                        {(apt.status === "PENDING" || apt.status === "CONFIRMED") && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-800">
                            <Clock3 size={14} />
                            {STATUS_LABELS[apt.status]}
                          </span>
                        )}

                        {apt.status === "COMPLETED" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs font-medium text-green-800">
                            <CheckCircle2 size={14} />
                            {STATUS_LABELS[apt.status]}
                          </span>
                        )}

                        {(apt.status === "CANCELED" || apt.status === "NO_SHOW") && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1.5 text-xs font-medium text-red-800">
                            <XCircle size={14} />
                            {STATUS_LABELS[apt.status]}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>

      <BottomNav
        basePath={`/b/${slug}`}
        logoUrl={business?.logoUrl}
        businessName={business?.name}
      />
    </div>
  );
}
