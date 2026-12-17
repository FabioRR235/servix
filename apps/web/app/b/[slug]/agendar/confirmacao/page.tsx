"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Scissors,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type ConfirmedAppointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  businessName: string;
  businessSlug: string;
  businessLogoUrl: string | null;
  timezone: string;
  professionalName: string;
  clientName: string;
  services: Array<{ name: string; price: number; durationMinutes: number }>;
};

function BookingConfirmationContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params.slug;
  const token = searchParams.get("token")?.trim() ?? "";

  const [data, setData] = useState<ConfirmedAppointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!token) {
        setError("Link de confirmação inválido.");
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(
          `/api/public/${slug}/appointments/manage?token=${encodeURIComponent(token)}`,
        );
        const body = await res.json();
        if (!res.ok) {
          setError(body.error ?? "Agendamento não encontrado.");
          return;
        }
        setData(body);
      } catch {
        setError("Erro ao carregar confirmação do agendamento.");
      } finally {
        setLoading(false);
      }
    }

    if (slug) {
      void load();
    }
  }, [slug, token]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 text-center text-card-foreground shadow-sm">
          <h1 className="text-lg font-semibold">Confirmação indisponível</h1>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          <Button asChild className="mt-6 w-full">
            <Link href={`/b/${slug}/agendar`}>Fazer novo agendamento</Link>
          </Button>
        </div>
      </main>
    );
  }

  const startsAt = new Date(data.startsAt);
  const dateLabel = new Intl.DateTimeFormat("pt-BR", {
    timeZone: data.timezone,
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(startsAt);

  const timeLabel = new Intl.DateTimeFormat("pt-BR", {
    timeZone: data.timezone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(startsAt);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <div className="flex flex-col items-center text-center">
          {data.businessLogoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={data.businessLogoUrl}
              alt={data.businessName}
              className="mb-3 size-14 rounded-2xl border border-border object-cover"
            />
          )}
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {data.businessName}
          </p>

          <div className="mt-4 flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
            <CheckCircle2 className="size-8" />
          </div>

          <h1 className="mt-3 text-xl font-bold">Agendamento confirmado!</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Seu horário foi reservado com sucesso.
          </p>
        </div>

        <div className="mt-6 space-y-3 rounded-2xl border border-border bg-muted/30 p-4 text-sm">
          <div className="flex items-start gap-3">
            <User className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Cliente</p>
              <p className="font-medium">{data.clientName}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Scissors className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Serviço(s)</p>
              <p className="font-medium">
                {data.services.map((s) => s.name).join(", ")}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <User className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Profissional</p>
              <p className="font-medium">{data.professionalName}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Data</p>
              <p className="font-medium capitalize">{dateLabel}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Horário</p>
              <p className="font-medium">{timeLabel}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2">
          <Button asChild className="w-full">
            <Link href={`/b/${slug}/agendamento/${encodeURIComponent(token)}`}>
              Gerenciar agendamento
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href={`/b/${slug}`}>Voltar para {data.businessName}</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

export default function BusinessBookingConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      }
    >
      <BookingConfirmationContent />
    </Suspense>
  );
}
