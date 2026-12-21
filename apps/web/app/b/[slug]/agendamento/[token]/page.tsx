"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { BottomNav } from "@/components/shared/nav/bottom-nav";
import { Button } from "@/components/ui/button";

type ManagedAppointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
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
    if (!data) return;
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
      setData({ ...data, status: "CANCELED" });
      toast.success("Agendamento cancelado com sucesso.");
    } finally {
      setCanceling(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-md p-6 text-center text-sm text-muted-foreground">
        Carregando agendamento...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md p-6 text-center">
        <h1 className="text-lg font-semibold">Agendamento indisponível</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    timeZone: data.timezone,
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(data.startsAt));

  return (
    <>
      <div className="mx-auto max-w-md space-y-4 p-6 pb-28">
        <h1 className="text-xl font-bold">{data.businessName}</h1>
        <div className="rounded-lg border p-4 space-y-2 text-sm">
          <p><strong>Cliente:</strong> {data.clientName}</p>
          <p><strong>Profissional:</strong> {data.professionalName}</p>
          <p><strong>Horário:</strong> {formattedDate}</p>
          <p><strong>Status:</strong> {data.status}</p>
          <div>
            <strong>Serviços:</strong>
            <ul className="mt-1 list-disc pl-5">
              {data.services.map((s, idx) => (
                <li key={idx}>
                  {s.name} ({s.durationMinutes} min)
                </li>
              ))}
            </ul>
          </div>
        </div>

        {data.status !== "CANCELED" && data.status !== "COMPLETED" && (
          <Button
            variant="destructive"
            className="w-full"
            onClick={handleCancel}
            disabled={canceling}
          >
            {canceling ? "Cancelando..." : "Cancelar agendamento"}
          </Button>
        )}
      </div>

      <BottomNav
        basePath={`/b/${params.slug}`}
        businessName={data.businessName}
      />
    </>
  );
}
