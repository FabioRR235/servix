"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "../ui/button";
import {
  BadgeCheck,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ListCheck,
  LogIn,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";

type WelcomePageProps = {
  businessName?: string;
  businessSlug?: string;
  logoUrl?: string | null;
  ctaHref?: string;
};

export function WelcomePage({
  businessName,
  businessSlug,
  logoUrl,
  ctaHref,
}: WelcomePageProps) {
  const router = useRouter();
  const isBusinessView = Boolean(businessName && businessSlug);

  if (isBusinessView) {
    return (
      <div className="flex flex-col justify-between min-h-screen bg-background">
        <section className="px-6 py-14 text-center">
          <div className="mb-5 flex flex-col items-center gap-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={businessName ?? "Estabelecimento"}
                className="h-20 w-20 rounded-2xl border border-border object-cover shadow-sm"
              />
            ) : (
              <Image
                src="/logo-servix.png"
                alt={businessName ?? "Servix"}
                width={140}
                height={50}
                className="h-auto w-auto"
                priority
              />
            )}
            <span className="inline-flex items-center rounded-full bg-accent px-4 py-1 text-sm font-semibold text-accent-foreground">
              {businessName}
            </span>
          </div>

          <h1 className="text-primary text-3xl md:text-5xl font-bold mb-4 max-w-2xl mx-auto">
            Agende seu horário sem complicação
          </h1>

          <p className="text-muted-foreground max-w-md mx-auto mb-8">
            Chega de esperar resposta no WhatsApp. Escolha seu serviço, veja
            horários disponíveis e agende em segundos.
          </p>

          <Button
            onClick={() => router.push(ctaHref || `/b/${businessSlug}/login`)}
            className="bg-primary text-primary-foreground px-7 py-6 rounded-xl text-lg font-medium hover:opacity-90 transition cursor-pointer"
          >
            <Calendar />
            Agendar agora
          </Button>
        </section>

        <section className="px-6 py-12 bg-muted/60">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-semibold mb-8 text-center text-foreground">
              Como funciona
            </h2>

            <div className="grid gap-6 md:grid-cols-3 text-center">
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-6">
                <ListCheck size={40} className="text-primary" />
                <p className="text-lg font-bold text-primary">1</p>
                <p className="font-medium text-card-foreground">
                  Escolha o serviço
                </p>
              </div>

              <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-6">
                <CalendarDays size={40} className="text-primary" />
                <p className="text-lg font-bold text-primary">2</p>
                <p className="font-medium text-card-foreground">
                  Selecione o horário
                </p>
              </div>

              <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-6">
                <BadgeCheck size={40} className="text-primary" />
                <p className="text-lg font-bold text-primary">3</p>
                <p className="font-medium text-card-foreground">
                  Confirme o agendamento
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Header */}
      <header className="w-full border-b border-border/70 bg-background/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <Image
              src="/logo-servix.png"
              alt="Servix"
              width={120}
              height={40}
              className="h-full w-auto object-contain"
              priority
            />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-foreground hover:text-primary"
            >
              <Link href="/login">Entrar</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="bg-primary text-primary-foreground hover:opacity-90"
            >
              <Link href="/cadastro">Criar conta</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div className="space-y-6 text-center lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full bg-accent/20 border border-accent/40 px-4 py-1.5 text-sm font-semibold text-accent-foreground">
                <Sparkles className="h-4 w-4 text-accent" />
                Agendamentos simplificados
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight leading-tight text-primary">
                Seu próximo agendamento começa aqui.
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0">
                Encontre estabelecimentos, escolha um horário e organize seus
                agendamentos em um só lugar.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                <Button
                  asChild
                  size="lg"
                  className="w-full sm:w-auto bg-primary text-primary-foreground hover:opacity-90 rounded-xl px-6 py-6 text-base font-semibold"
                >
                  <Link href="/estabelecimentos">
                    <Search className="h-5 w-5" />
                    Encontrar estabelecimentos
                  </Link>
                </Button>

                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto border-primary/30 text-primary hover:bg-primary/5 rounded-xl px-6 py-6 text-base font-medium"
                >
                  <Link href="/login">
                    <LogIn className="h-5 w-5" />
                    Entrar na minha conta
                  </Link>
                </Button>
              </div>
            </div>

            {/* Schedule illustration card */}
            <div className="mx-auto w-full max-w-md lg:max-w-lg">
              <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                      <CalendarCheck2 className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-card-foreground">
                        Agenda online
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Disponível 24 horas por dia
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary/20 px-3 py-1 text-xs font-semibold text-secondary-foreground">
                    <Clock3 className="h-3.5 w-3.5" />
                    Em tempo real
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-2 mb-6 text-center">
                  {["S", "T", "Q", "Q", "S", "S", "D"].map((day, idx) => (
                    <span
                      key={`${day}-${idx}`}
                      className="text-xs font-medium text-muted-foreground"
                    >
                      {day}
                    </span>
                  ))}
                  {[12, 13, 14, 15, 16, 17, 18].map((num) => {
                    const isSelected = num === 15;
                    return (
                      <div
                        key={num}
                        className={`h-10 rounded-xl flex items-center justify-center text-sm font-semibold transition ${
                          isSelected
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-muted/70 text-foreground"
                        }`}
                      >
                        {num}
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/40 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <CalendarClock className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          09:30 · Horário disponível
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Confirmação imediata
                        </p>
                      </div>
                    </div>
                    <CheckCircle2 className="h-5 w-5 text-accent" />
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-border bg-background/60 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <CalendarDays className="h-5 w-5 text-secondary" />
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          14:00 · Horário disponível
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Escolha o melhor período
                        </p>
                      </div>
                    </div>
                    <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="bg-card border-y border-border/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
            <div className="text-center max-w-xl mx-auto mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-primary mb-2">
                Como funciona
              </h2>
              <p className="text-muted-foreground">
                Uma plataforma. Diferentes estabelecimentos. Agendamentos mais
                simples.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-background/60 p-6 flex flex-col items-start gap-3">
                <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <Search className="h-6 w-6" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-accent">
                  Passo 1
                </span>
                <h3 className="text-xl font-bold text-foreground">Encontre</h3>
                <p className="text-sm text-muted-foreground">
                  Descubra estabelecimentos e acesse a página de agendamento de
                  cada local.
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-background/60 p-6 flex flex-col items-start gap-3">
                <div className="h-12 w-12 rounded-2xl bg-secondary/20 text-primary flex items-center justify-center">
                  <CalendarDays className="h-6 w-6" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-accent">
                  Passo 2
                </span>
                <h3 className="text-xl font-bold text-foreground">Escolha</h3>
                <p className="text-sm text-muted-foreground">
                  Selecione um horário disponível de forma rápida, sem precisar
                  esperar resposta.
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-background/60 p-6 flex flex-col items-start gap-3">
                <div className="h-12 w-12 rounded-2xl bg-accent/20 text-accent-foreground flex items-center justify-center">
                  <BadgeCheck className="h-6 w-6" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-accent">
                  Passo 3
                </span>
                <h3 className="text-xl font-bold text-foreground">Confirme</h3>
                <p className="text-sm text-muted-foreground">
                  Organize seus agendamentos e acompanhe tudo em um só lugar.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Platform benefits */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">
                  Diversos estabelecimentos
                </h3>
                <p className="text-sm text-muted-foreground">
                  Cada negócio mantém sua própria identidade dentro da
                  experiência de agendamento.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-secondary/20 text-primary flex items-center justify-center">
                <Clock3 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">
                  Mais agilidade no dia a dia
                </h3>
                <p className="text-sm text-muted-foreground">
                  Agende quando quiser, pelo celular ou computador, em poucos
                  cliques.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-accent/20 text-accent-foreground flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">
                  Experiência segura
                </h3>
                <p className="text-sm text-muted-foreground">
                  Seus dados e agendamentos organizados com privacidade em cada
                  estabelecimento.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/70 bg-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-bold text-primary">Servix</span>
            <span>·</span>
            <span>Agendamentos simplificados</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/estabelecimentos"
              className="hover:text-primary transition"
            >
              Estabelecimentos
            </Link>
            <Link href="/login" className="hover:text-primary transition">
              Entrar
            </Link>
            <Link href="/cadastro" className="hover:text-primary transition">
              Criar conta
            </Link>
            <Link
              href="/cadastro-negocio"
              className="hover:text-primary transition"
            >
              Para estabelecimentos
            </Link>
            <Link href="/adminLogin" className="hover:text-primary transition">
              Painel admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
