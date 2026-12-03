"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CalendarDays, Clock, CircleDollarSign, Loader2, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type PublicBusiness = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  mode: "SOLO" | "TEAM";
};

type PublicService = {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
};

type PublicMember = {
  id: string;
  name: string;
  role: string;
  serviceIds: string[];
};

export default function PublicBookingPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<PublicBusiness | null>(null);
  const [services, setServices] = useState<PublicService[]>([]);
  const [members, setMembers] = useState<PublicMember[]>([]);

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [date, setDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string>("");

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await fetch(`/api/public/${slug}/services`);
        if (!res.ok) {
          setBusiness(null);
          return;
        }
        const data = await res.json();
        setBusiness(data.business);
        setServices(data.services ?? []);
        setMembers(data.members ?? []);
        if (data.members?.length === 1) {
          setSelectedMemberId(data.members[0].id);
        }
      } finally {
        setLoading(false);
      }
    }
    if (slug) void load();
  }, [slug]);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds],
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.durationMinutes, 0),
    [selectedServices],
  );

  const totalPrice = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.price, 0),
    [selectedServices],
  );

  const eligibleMembers = useMemo(() => {
    if (members.length <= 1) return members;
    if (selectedServiceIds.length === 0) return members;
    return members.filter(
      (m) =>
        m.serviceIds.length === 0 ||
        selectedServiceIds.every((id) => m.serviceIds.includes(id)),
    );
  }, [members, selectedServiceIds]);

  useEffect(() => {
    async function fetchSlots() {
      if (!date || totalDuration <= 0) {
        setSlots([]);
        return;
      }
      try {
        setLoadingSlots(true);
        setSelectedTime("");
        const qs = new URLSearchParams({
          date,
          durationMinutes: String(totalDuration),
        });
        if (selectedMemberId) {
          qs.set("memberId", selectedMemberId);
        }
        const res = await fetch(`/api/public/${slug}/availability?${qs.toString()}`);
        if (!res.ok) {
          setSlots([]);
          return;
        }
        const data = await res.json();
        setSlots(data.slots ?? []);
      } finally {
        setLoadingSlots(false);
      }
    }
    if (business) void fetchSlots();
  }, [business, slug, date, totalDuration, selectedMemberId]);

  function toggleService(id: string) {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedServiceIds.length === 0 || !date || !selectedTime) {
      toast.error("Selecione serviço, data e horário.");
      return;
    }
    if (!clientName.trim() || !clientPhone.trim()) {
      toast.error("Informe seu nome e telefone.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/public/${slug}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName,
          clientPhone,
          clientEmail: clientEmail || undefined,
          serviceIds: selectedServiceIds,
          date,
          time: selectedTime,
          memberId: selectedMemberId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Não foi possível confirmar o agendamento.");
        return;
      }

      toast.success("Agendamento confirmado!");
      router.push(`/agendar/confirmacao?token=${data.reviewToken ?? ""}`);
    } catch {
      toast.error("Erro ao enviar agendamento.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 p-6 text-center">
        <h1 className="text-2xl font-bold">Negócio não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          Verifique o link informado e tente novamente.
        </p>
      </div>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8">
      <header className="mb-8 flex items-center gap-4">
        {business.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={business.logoUrl}
            alt={business.name}
            className="h-12 w-12 rounded-xl object-cover"
          />
        )}
        <div>
          <h1 className="text-2xl font-bold text-primary">{business.name}</h1>
          <p className="text-sm text-muted-foreground">
            Escolha os serviços, data e horário para agendar
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-3 font-semibold">1. Serviços</h2>
            <div className="space-y-2">
              {services.map((service) => {
                const selected = selectedServiceIds.includes(service.id);
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => toggleService(service.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                      selected
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <span className="font-medium">{service.name}</span>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="size-3.5 text-primary" />
                        {service.durationMinutes} min
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-primary">
                        <CircleDollarSign className="size-3.5" />
                        R$ {service.price.toFixed(2)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {eligibleMembers.length > 1 && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-semibold">
                <User className="size-4 text-primary" />
                2. Profissional
              </h2>
              <div className="flex flex-wrap gap-2">
                {eligibleMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedMemberId(member.id)}
                    className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
                      selectedMemberId === member.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:border-primary"
                    }`}
                  >
                    {member.name}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <CalendarDays className="size-4 text-primary" />
              Data e horário
            </h2>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mb-4 h-11"
            />

            {totalDuration === 0 ? (
              <p className="text-sm text-muted-foreground">
                Selecione ao menos um serviço para ver os horários.
              </p>
            ) : loadingSlots ? (
              <p className="text-sm text-muted-foreground">
                Buscando horários disponíveis...
              </p>
            ) : slots.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum horário disponível nesta data.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedTime(slot)}
                    className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                      selectedTime === slot
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:border-primary"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="h-fit space-y-5 rounded-2xl border border-border bg-card p-5">
          <h2 className="font-semibold">Seus dados</h2>
          <div className="space-y-3">
            <Input
              placeholder="Nome completo"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
            />
            <Input
              placeholder="Telefone / WhatsApp"
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
            />
            <Input
              type="email"
              placeholder="E-mail (opcional)"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
            />
          </div>

          <div className="space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Duração total</span>
              <strong>{totalDuration} min</strong>
            </div>
            <div className="flex justify-between text-base">
              <span className="font-semibold">Total</span>
              <strong className="text-primary">R$ {totalPrice.toFixed(2)}</strong>
            </div>
          </div>

          <Button type="submit" className="h-11 w-full" disabled={submitting}>
            {submitting ? "Confirmando..." : "Confirmar agendamento"}
          </Button>
        </aside>
      </form>
    </main>
  );
}
