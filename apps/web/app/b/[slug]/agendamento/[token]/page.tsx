"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  Calendar,
  Clock,
  User,
  Scissors,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Store,
  XCircle,
} from "lucide-react";
import { BottomNav } from "@/components/shared/nav/bottom-nav";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/shared/loading";

type ManagedAppointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  canCancel: boolean;
  cancellationReason: string | null;
  cancellationMinHours: number;
  businessName: string;
  businessSlug: string;
  timezone: string;
  professionalName: string;
  clientName: string;
  services: Array<{ name: string; price: number; durationMinutes: number }>;
};

export default function ManageAppointmentPage() {
  const params = useParams<{ slug: string; token: string }>();
  const [data, setData] = useState<ManagedAppointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(
          `/api/public/${params.slug}/appointments/manage?token=${encodeURIComponent(params.token)}`,
        );
        const body = await res.json();
        if (!res.ok) {
          setError(body.error ?? "Link inválido ou expirado.");
          return;
        }
        setData(body);
      } catch {
        setError("Erro ao carregar agendamento.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [params.slug, params.token]);

  async function handleCancel() {
    if (!data || canceling) return;
    try {
      setCanceling(true);
      const res = await fetch(
        `/api/public/${params.slug}/appointments/manage?token=${encodeURIComponent(params.token)}`,
        { method: "DELETE" },
      );
      const body = await res.json();
      if (!res.ok) {
        toast.error(body.error ?? "Não foi possível cancelar.");
        return;
      }
      setData({
        ...data,
        status: "CANCELED",
        canCancel: false,
        cancellationReason: "Este agendamento já foi cancelado.",
      });
      toast.success("Agendamento cancelado com sucesso.");
    } catch {
      toast.error("Erro ao cancelar agendamento.");
    } finally {
      setCanceling(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-4 pb-28 sm:p-6">
        <div className="rounded-2xl border bg-card p-6 space-y-3">
          <Skeleton className="mx-auto h-12 w-12 rounded-2xl" />
          <Skeleton className="mx-auto h-6 w-48" />
          <Skeleton className="mx-auto h-4 w-36" />
        </div>
        <div className="rounded-2xl border bg-card p-5 space-y-4">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md p-6 text-center">
        <div className="rounded-2xl border bg-card p-6 space-y-3">
          <AlertCircle className="mx-auto size-10 text-destructive" />
          <h1 className="text-lg font-semibold">Agendamento indisponível</h1>
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  const startDate = new Date(data.startsAt);
  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    timeZone: data.timezone,
    dateStyle: "full",
  }).format(startDate);
  const formattedTime = new Intl.DateTimeFormat("pt-BR", {
    timeZone: data.timezone,
    timeStyle: "short",
  }).format(startDate);

  const isCanceled = data.status === "CANCELED";

  return (
    <>
      <div className="mx-auto max-w-md space-y-5 p-4 pb-28 sm:p-6">
        {/* Header do estabelecimento */}
        <div className="rounded-2xl border bg-card p-5 text-center shadow-sm sm:p-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Store className="size-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            {data.businessName}
          </h1>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {isCanceled ? (
              <>
                <XCircle className="size-3.5 text-destructive" />
                <span className="text-destructive">Agendamento cancelado</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-3.5 text-emerald-600" />
                <span className="text-emerald-700 dark:text-emerald-400">
                  Resumo do seu agendamento
                </span>
              </>
            )}
          </div>
        </div>

        {/* Detalhes principais */}
        <div className="divide-y divide-border rounded-2xl border bg-card shadow-sm">
          <div className="flex items-start gap-3 p-4">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <User className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">
                Cliente
              </p>
              <p className="truncate text-sm font-semibold">{data.clientName}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <User className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">
                Profissional
              </p>
              <p className="truncate text-sm font-semibold">
                {data.professionalName}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Calendar className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">
                Data e horário
              </p>
              <p className="text-sm font-semibold capitalize">{formattedDate}</p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-primary">
                <Clock className="size-3.5" />
                {formattedTime}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Scissors className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">
                Serviços
              </p>
              <ul className="mt-1.5 space-y-1.5">
                {data.services.map((s, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{s.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {s.durationMinutes} min
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Ação de cancelamento */}
        {data.canCancel ? (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4 space-y-3">
            <p className="text-xs text-muted-foreground text-center">
              Precisa desmarcar? Você pode cancelar diretamente por aqui.
            </p>
            <Button
              variant="destructive"
              size="lg"
              className="w-full cursor-pointer rounded-full gap-2 font-semibold"
              onClick={handleCancel}
              disabled={canceling}
            >
              {canceling ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Cancelando...
                </>
              ) : (
                <>
                  <XCircle className="size-4" />
                  Cancelar agendamento
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
            <p className="font-semibold">Cancelamento indisponível</p>
            <p className="mt-1">
              {data.cancellationReason ??
                "Este agendamento não pode mais ser cancelado."}
            </p>
          </div>
        )}
      </div>

      <BottomNav
        basePath={`/b/${params.slug}`}
        businessName={data.businessName}
      />
    </>
  );
}
