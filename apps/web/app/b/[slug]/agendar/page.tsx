"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock,
  Loader2,
  Plus,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { PhoneInput } from "@/components/shared/phone-input";
import { BottomNav } from "@/components/shared/nav/bottom-nav";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/auth.store";

type PublicBusiness = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor?: string;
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
  imageUrl?: string | null;
  role: string;
  serviceIds: string[];
  openDays?: number[];
  blockedDates?: string[];
};

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDuration(minutes: number) {
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
  }
  return `${minutes}m`;
}

function generateCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const totalDays = lastDay.getDate();
  const startWeekDay = firstDay.getDay();

  const previousDays = Array.from({ length: startWeekDay }, (_, index) => {
    const date = new Date(year, month, index - startWeekDay + 1);
    return { date, outOfMonth: true };
  });

  const monthDays = Array.from({ length: totalDays }, (_, index) => {
    const date = new Date(year, month, index + 1);
    return { date, outOfMonth: false };
  });

  const totalCells = previousDays.length + monthDays.length;
  const trailingDays = Array.from({ length: 42 - totalCells }, (_, index) => {
    const date = new Date(year, month + 1, index + 1);
    return { date, outOfMonth: true };
  });

  return [...previousDays, ...monthDays, ...trailingDays];
}

export default function PublicBookingPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  const today = useMemo(() => new Date(), []);
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<PublicBusiness | null>(null);
  const [services, setServices] = useState<PublicService[]>([]);
  const [members, setMembers] = useState<PublicMember[]>([]);

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [showServices, setShowServices] = useState(true);
  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [date, setDate] = useState<string>(() => formatDateKey(new Date()));
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string>("");

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [editingClientInfo, setEditingClientInfo] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loggedClient = useAuthStore((s) => s.cliente);
  const isLoggedClient = Boolean(loggedClient?.nome && loggedClient?.telefone);

  useEffect(() => {
    if (!loggedClient) return;
    setClientName((prev) => prev || loggedClient.nome || "");
    setClientPhone((prev) => prev || loggedClient.telefone || "");
    setClientEmail((prev) => prev || loggedClient.email || "");
  }, [loggedClient]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    async function loadLoggedUser() {
      try {
        const res = await fetch(`/api/public/${slug}/me`);
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          user?: { name?: string | null; email?: string | null; phone?: string | null };
          client?: { name?: string | null; email?: string | null; phone?: string | null } | null;
        };
        const name = data.client?.name || data.user?.name || "";
        const phone = data.client?.phone || data.user?.phone || "";
        const email = data.client?.email || data.user?.email || "";
        if (name) setClientName((prev) => prev || name);
        if (phone) setClientPhone((prev) => prev || phone);
        if (email) setClientEmail((prev) => prev || email);
      } catch {
        // Ignore if not authenticated
      }
    }
    void loadLoggedUser();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    try {
      const raw = sessionStorage.getItem(`booking_draft:${slug}`);
      if (!raw) return;
      const draft = JSON.parse(raw) as {
        selectedServiceIds?: string[];
        selectedMemberId?: string;
        date?: string;
        selectedTime?: string;
        clientName?: string;
        clientPhone?: string;
        clientEmail?: string;
      };
      if (draft.selectedServiceIds?.length) setSelectedServiceIds(draft.selectedServiceIds);
      if (typeof draft.selectedMemberId === "string") setSelectedMemberId(draft.selectedMemberId);
      if (draft.date) setDate(draft.date);
      if (draft.selectedTime) setSelectedTime(draft.selectedTime);
      if (draft.clientName) setClientName(draft.clientName);
      if (draft.clientPhone) setClientPhone(draft.clientPhone);
      if (draft.clientEmail) setClientEmail(draft.clientEmail);
      sessionStorage.removeItem(`booking_draft:${slug}`);
    } catch {
      // Ignore malformed draft
    }
  }, [slug]);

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

  const calendarDays = useMemo(
    () => generateCalendarDays(currentYear, currentMonth),
    [currentYear, currentMonth],
  );

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds],
  );

  const availableServices = useMemo(
    () => services.filter((s) => !selectedServiceIds.includes(s.id)),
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
          serviceIds: selectedServiceIds.join(","),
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
  }, [business, slug, date, totalDuration, selectedServiceIds, selectedMemberId]);

  function previousMonth() {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
      return;
    }
    setCurrentMonth((m) => m - 1);
  }

  function nextMonth() {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
      return;
    }
    setCurrentMonth((m) => m + 1);
  }

  function selectDate(day: Date, outOfMonth: boolean) {
    if (outOfMonth) return;
    const todayZero = new Date();
    todayZero.setHours(0, 0, 0, 0);
    const dayZero = new Date(day);
    dayZero.setHours(0, 0, 0, 0);
    if (dayZero < todayZero) return;

    setDate(formatDateKey(day));
    setSelectedTime("");
  }

  function addService(id: string) {
    setSelectedServiceIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setShowServices(false);
  }

  function removeService(id: string) {
    setSelectedServiceIds((prev) => prev.filter((item) => item !== id));
  }

  const canBook = Boolean(
    date &&
      selectedTime &&
      selectedServiceIds.length > 0 &&
      clientName.trim() &&
      clientPhone.trim() &&
      !submitting,
  );

  async function handleConfirmBooking() {
    if (!canBook) {
      toast.error("Preencha serviço, data, horário e seus dados.");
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
      if (res.status === 401) {
        try {
          sessionStorage.setItem(
            `booking_draft:${slug}`,
            JSON.stringify({
              selectedServiceIds,
              selectedMemberId,
              date,
              selectedTime,
              clientName,
              clientPhone,
              clientEmail,
            }),
          );
        } catch {
          // Ignore storage errors
        }
        toast.info("Entre com Google para confirmar seu agendamento.");
        await signIn("google", { callbackUrl: `/b/${slug}/agendar` });
        return;
      }
      if (!res.ok) {
        toast.error(data.error ?? "Não foi possível confirmar o agendamento.");
        return;
      }

      toast.success("Agendamento realizado!");
      router.push(
        data.manageToken
          ? `/b/${slug}/agendamento/${data.manageToken}`
          : `/b/${slug}/agendar`,
      );
    } catch {
      toast.error("Erro ao enviar agendamento.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-background p-6 text-center text-foreground">
        <h1 className="text-2xl font-bold">Negócio não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          Verifique o link informado e tente novamente.
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 py-5 pb-28 text-foreground">
      <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[420px_1fr]">
        <div className="mx-auto flex min-h-[calc(100vh-40px)] w-full max-w-sm flex-col rounded-[2rem] bg-card px-4 py-6 pb-10 text-card-foreground shadow-sm lg:max-w-none">
          <header className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => router.back()}
                className="cursor-pointer text-foreground"
                aria-label="Voltar"
              >
                <ArrowLeft size={20} />
              </button>

              {business.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={business.logoUrl}
                  alt={business.name}
                  className="size-8 rounded-lg border border-border object-cover"
                />
              )}

              <div>
                <h1 className="text-sm font-bold leading-tight">
                  {business.name}
                </h1>
                <p className="text-[11px] text-muted-foreground">
                  Agendamento online
                </p>
              </div>
            </div>
          </header>

          <section>
            <h2 className="mb-2 text-sm font-bold">Selecione a data</h2>

            <div className="rounded-2xl bg-accent/40 p-4">
              <div className="mb-4 flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-primary-foreground">
                <button
                  type="button"
                  onClick={previousMonth}
                  className="cursor-pointer"
                  aria-label="Mês anterior"
                >
                  <ChevronLeft size={24} />
                </button>

                <strong className="text-sm">
                  {MESES[currentMonth]} - {currentYear}
                </strong>

                <button
                  type="button"
                  onClick={nextMonth}
                  className="cursor-pointer"
                  aria-label="Próximo mês"
                >
                  <ChevronRight size={24} />
                </button>
              </div>

              <div className="mb-3 grid grid-cols-7 text-center text-xs text-muted-foreground">
                <span>Dom</span>
                <span>Seg</span>
                <span>Ter</span>
                <span>Qua</span>
                <span>Quin</span>
                <span>Sex</span>
                <span>Sab</span>
              </div>

              <div className="grid grid-cols-7 gap-y-4 text-center text-xs font-bold">
                {calendarDays.map((item) => {
                  const key = formatDateKey(item.date);
                  const active = date === key;

                  const todayZero = new Date();
                  todayZero.setHours(0, 0, 0, 0);

                  const dayZero = new Date(item.date);
                  dayZero.setHours(0, 0, 0, 0);

                  const past = dayZero < todayZero;

                  const targetMembers = selectedMemberId
                    ? members.filter((m) => m.id === selectedMemberId)
                    : members;

                  const dayOfWeek = item.date.getDay();
                  const dateUnavailable =
                    targetMembers.length > 0 &&
                    !targetMembers.some((m) => {
                      const openDays = m.openDays ?? [0, 1, 2, 3, 4, 5, 6];
                      const blocked = m.blockedDates ?? [];
                      return openDays.includes(dayOfWeek) && !blocked.includes(key);
                    });

                  const isDisabled = item.outOfMonth || past || dateUnavailable;

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => selectDate(item.date, item.outOfMonth || dateUnavailable)}
                      className={`mx-auto flex size-8 items-center justify-center rounded-full transition ${
                        active && !isDisabled
                          ? "bg-primary text-primary-foreground"
                          : isDisabled
                            ? "cursor-not-allowed text-muted-foreground/40"
                            : "cursor-pointer text-foreground hover:bg-primary/15"
                      }`}
                    >
                      {String(item.date.getDate()).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="mt-5 space-y-3">
            {selectedServices.length > 0 && (
              <div className="space-y-3">
                {selectedServices.slice(0, 1).map((service) => (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => removeService(service.id)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-md border border-border bg-muted px-3 py-3 text-xs font-semibold"
                  >
                    <span>{service.name}</span>

                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1">
                        <Clock
                          size={14}
                          className="rounded-full bg-primary p-0.5 text-primary-foreground"
                        />
                        {formatDuration(service.durationMinutes)}
                      </span>

                      <span className="flex items-center gap-1">
                        <CircleDollarSign
                          size={14}
                          className="text-green-700"
                        />
                        R$ {service.price.toFixed(2)}
                      </span>
                    </div>
                  </button>
                ))}

                {selectedServices.length > 1 && (
                  <div className="rounded-md border border-border bg-muted px-3 py-2">
                    {selectedServices.slice(1).map((service) => (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => removeService(service.id)}
                        className="flex w-full cursor-pointer items-center justify-between py-3 text-xs font-semibold"
                      >
                        <span>{service.name}</span>

                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1">
                            <Clock
                              size={14}
                              className="rounded-full bg-primary p-0.5 text-primary-foreground"
                            />
                            {formatDuration(service.durationMinutes)}
                          </span>

                          <span className="flex items-center gap-1">
                            <CircleDollarSign
                              size={14}
                              className="text-green-700"
                            />
                            R$ {service.price.toFixed(2)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(showServices || selectedServices.length === 0) &&
              availableServices.length > 0 && (
                <div className="rounded-md border border-border bg-muted px-3 py-3">
                  <div className="space-y-2">
                    <h3 className="px-1 pb-1 text-xs font-bold text-foreground">
                      Selecione o serviço
                    </h3>

                    {availableServices.map((service) => (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => addService(service.id)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-lg bg-card px-2 py-3 text-left text-xs font-semibold text-card-foreground transition hover:bg-background"
                      >
                        <span>{service.name}</span>

                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1">
                            <Clock
                              size={14}
                              className="rounded-full bg-primary p-0.5 text-primary-foreground"
                            />
                            {formatDuration(service.durationMinutes)}
                          </span>

                          <span className="flex items-center gap-1">
                            <CircleDollarSign
                              size={14}
                              className="text-green-700"
                            />
                            R$ {service.price.toFixed(2)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

            {selectedServices.length > 0 &&
              selectedServiceIds.length < services.length && (
                <button
                  type="button"
                  onClick={() => setShowServices((prev) => !prev)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-primary py-3 text-xs font-bold text-primary"
                >
                  {showServices ? "Fechar" : "Adicionar Serviço"}
                  <Plus size={16} />
                </button>
              )}
          </section>

          {eligibleMembers.length > 1 && (
            <section className="mt-5 space-y-2">
              <h2 className="flex items-center gap-1.5 text-sm font-bold">
                <User className="size-4 text-primary" />
                Profissional
              </h2>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMemberId("")}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    selectedMemberId === ""
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary"
                  }`}
                >
                  Qualquer profissional
                </button>
                {eligibleMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedMemberId(member.id)}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      selectedMemberId === member.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:border-primary"
                    }`}
                  >
                    {member.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={member.imageUrl}
                        alt={member.name}
                        className="size-6 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <User className="size-3.5" />
                      </span>
                    )}
                    <span>{member.name}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="mt-8">
            <h2 className="mb-4 text-sm font-bold">Selecione a hora</h2>

            {totalDuration === 0 && (
              <p className="text-center text-sm text-muted-foreground">
                Selecione pelo menos um serviço para ver os horários.
              </p>
            )}

            {totalDuration > 0 && loadingSlots && (
              <p className="text-center text-sm text-muted-foreground">
                Buscando horários disponíveis...
              </p>
            )}

            {totalDuration > 0 && !loadingSlots && slots.length === 0 && (
              <p className="text-center text-sm text-muted-foreground">
                Nenhum horário disponível para esta data.
              </p>
            )}

            {totalDuration > 0 && !loadingSlots && slots.length > 0 && (
              <>
                <p className="mb-5 text-center text-3xl font-bold text-primary">
                  {selectedTime || "Selecione"}
                </p>

                <div className="grid grid-cols-3 gap-3">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedTime(slot)}
                      className={`cursor-pointer rounded-xl border px-3 py-4 text-lg font-bold transition ${
                        selectedTime === slot
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:border-primary"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="mt-8 space-y-3 lg:hidden">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Seus dados</h2>
              {isLoggedClient && (
                <button
                  type="button"
                  onClick={() => setEditingClientInfo((prev) => !prev)}
                  className="cursor-pointer text-xs font-semibold text-primary hover:underline"
                >
                  {editingClientInfo ? "Usar dados da conta" : "Alterar"}
                </button>
              )}
            </div>

            {isLoggedClient && !editingClientInfo ? (
              <div className="rounded-xl border border-border bg-muted/50 px-3 py-2.5 text-xs">
                <p className="font-semibold text-foreground">{clientName}</p>
                <p className="text-muted-foreground">
                  {clientPhone}
                  {clientEmail ? ` • ${clientEmail}` : ""}
                </p>
              </div>
            ) : (
              <>
                <Input
                  placeholder="Seu nome *"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
                <PhoneInput
                  placeholder="Seu WhatsApp / Telefone *"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                />
                <Input
                  type="email"
                  placeholder="Seu e-mail (opcional)"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                />
              </>
            )}
          </section>

          <div className="mt-auto pt-8 lg:hidden">
            <div className="mb-4 rounded-xl bg-muted px-4 py-3 text-xs">
              <div className="flex justify-between">
                <span>Total</span>
                <strong>R$ {totalPrice.toFixed(2).replace(".", ",")}</strong>
              </div>

              <div className="mt-1 flex justify-between">
                <span>Duração</span>
                <strong>{totalDuration} min</strong>
              </div>
            </div>

            <button
              type="button"
              disabled={!canBook}
              onClick={handleConfirmBooking}
              className={`w-full rounded-lg py-4 text-sm font-bold transition ${
                canBook
                  ? "cursor-pointer bg-primary text-primary-foreground"
                  : "cursor-not-allowed bg-muted text-muted-foreground"
              }`}
            >
              {submitting ? "Confirmando..." : "Confirmar agendamento"}
            </button>
          </div>
        </div>

        <aside className="hidden h-fit rounded-[2rem] bg-card p-6 text-card-foreground shadow-sm lg:block">
          <h2 className="mb-6 text-xl font-bold">Resumo do agendamento</h2>

          <div className="space-y-4 text-sm">
            <div className="flex justify-between border-b border-border pb-3">
              <span className="text-muted-foreground">Data</span>
              <strong>
                {date
                  ? new Date(`${date}T00:00:00`).toLocaleDateString("pt-BR")
                  : "-"}
              </strong>
            </div>

            <div className="flex justify-between border-b border-border pb-3">
              <span className="text-muted-foreground">Horário</span>
              <strong>{selectedTime || "-"}</strong>
            </div>

            <div className="border-b border-border pb-3">
              <div className="mb-2 flex justify-between">
                <span className="text-muted-foreground">Serviços</span>
                <strong>{selectedServices.length}</strong>
              </div>

              {selectedServices.length > 0 && (
                <div className="space-y-2">
                  {selectedServices.map((service) => (
                    <div
                      key={service.id}
                      className="flex justify-between rounded-lg bg-muted px-3 py-2 text-xs font-semibold"
                    >
                      <span>{service.name}</span>
                      <span>R$ {service.price.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between border-b border-border pb-3">
              <span className="text-muted-foreground">Duração</span>
              <strong>{totalDuration} min</strong>
            </div>

            <div className="flex justify-between text-lg">
              <span className="font-semibold">Total</span>
              <strong className="text-primary">
                R$ {totalPrice.toFixed(2).replace(".", ",")}
              </strong>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-border pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Seus dados</h3>
              {isLoggedClient && (
                <button
                  type="button"
                  onClick={() => setEditingClientInfo((prev) => !prev)}
                  className="cursor-pointer text-xs font-semibold text-primary hover:underline"
                >
                  {editingClientInfo ? "Usar dados da conta" : "Alterar"}
                </button>
              )}
            </div>

            {isLoggedClient && !editingClientInfo ? (
              <div className="rounded-xl border border-border bg-muted/50 px-3 py-2.5 text-xs">
                <p className="font-semibold text-foreground">{clientName}</p>
                <p className="text-muted-foreground">
                  {clientPhone}
                  {clientEmail ? ` • ${clientEmail}` : ""}
                </p>
              </div>
            ) : (
              <>
                <Input
                  placeholder="Seu nome *"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
                <PhoneInput
                  placeholder="Seu WhatsApp / Telefone *"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                />
                <Input
                  type="email"
                  placeholder="Seu e-mail (opcional)"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                />
              </>
            )}
          </div>

          <button
            type="button"
            disabled={!canBook}
            onClick={handleConfirmBooking}
            className={`mt-6 w-full rounded-xl py-4 text-sm font-bold transition ${
              canBook
                ? "cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
                : "cursor-not-allowed bg-muted text-muted-foreground"
            }`}
          >
            {submitting ? "Confirmando..." : "Confirmar agendamento"}
          </button>
        </aside>
      </div>
      <BottomNav
        basePath={`/b/${slug}`}
        logoUrl={business.logoUrl}
        businessName={business.name}
      />
    </main>
  );
}
