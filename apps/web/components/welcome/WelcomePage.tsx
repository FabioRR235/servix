"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Button } from "../ui/button";
import { BadgeCheck, Building2, Calendar, CalendarDays, ListCheck, LogIn } from "lucide-react";
import { servicosMock } from "@/mocks/servicos/servicos";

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
  const services = Object.values(servicosMock);
  const isBusinessView = Boolean(businessName && businessSlug);
  function formatDuration(minutes: number) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    if (!hours) return `${mins} min`;
    if (!mins) return `${hours}h`;

    return `${hours}h${mins}`;
  }
  return (
    <div className="flex flex-col justify-between min-h-screen">
      <section className="px-6 py-12 text-center bg-background">
        <div className="mb-4 flex flex-col items-center gap-3">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={businessName ?? "Servix"}
              className="h-16 w-16 rounded-2xl border border-border object-cover"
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
          {businessName && (
            <span className="inline-flex items-center rounded-full bg-accent px-4 py-1 text-sm font-semibold text-accent-foreground">
              {businessName}
            </span>
          )}
        </div>

        <h1 className="text-primary text-3xl md:text-5xl font-bold mb-4">
          {isBusinessView
            ? "Agende seu horário sem complicação"
            : "Sua agenda online, com a identidade do seu negócio"}
        </h1>

        <p className="text-muted-foreground max-w-md mx-auto mb-6">
          {isBusinessView
            ? "Chega de esperar resposta no WhatsApp. Escolha seu serviço, veja horários disponíveis e agende em segundos."
            : "Gerencie agendamentos, clientes, equipe e financeiro em um só lugar, com página exclusiva para seus clientes agendarem."}
        </p>

        {isBusinessView ? (
          <Button
            onClick={() =>
              router.push(ctaHref || `/b/${businessSlug}/login`)
            }
            className="bg-primary text-primary-foreground p-6 rounded-xl text-lg font-medium hover:opacity-90 transition cursor-pointer"
          >
            <Calendar />
            Agendar agora
          </Button>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              onClick={() => router.push("/cadastro-negocio")}
              className="bg-primary text-primary-foreground p-6 rounded-xl text-lg font-medium hover:opacity-90 transition cursor-pointer"
            >
              <Building2 />
              Cadastrar meu negócio
            </Button>

            <Button
              variant="outline"
              onClick={() => router.push("/adminLogin")}
              className="p-6 rounded-xl text-lg font-medium cursor-pointer"
            >
              <LogIn />
              Entrar no painel
            </Button>
          </div>
        )}
      </section>

      <section className="px-6 py-10 bg-muted">
        <h2 className="text-2xl font-semibold mb-6 text-center">
          Serviços disponíveis
        </h2>

        {/* <Carousel className="relative" opts={{ loop: true }}>
          <CarouselContent>
            {[
              { name: "Corte", price: "R$ 40", time: "30 min" },
              { name: "Escova", price: "R$ 60", time: "45 min" },
              { name: "Luzes", price: "R$ 150", time: "2h" },
            ].map((service) => (
              <CarouselItem key={service.name}>
                <div className="border rounded-xl p-4 shadow-sm text-center">
                  <h3 className="font-semibold text-lg">{service.name}</h3>
                  <p className="text-gray-500">{service.time}</p>
                  <p className="mt-2 font-bold">{service.price}</p>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>

          <CarouselPrevious className="left-2 top-1/2 -translate-y-1/2 z-10" />
          <CarouselNext className="right-2 top-1/2 -translate-y-1/2 z-10" />
        </Carousel> */}

        <Carousel className="relative" opts={{ loop: true }}>
          <CarouselContent>
            {services.map((service) => (
              <CarouselItem
                key={service.id}
                className="md:basis-1/2 lg:basis-1/3"
              >
                <div className="border border-border bg-card text-card-foreground rounded-xl p-4 shadow-sm text-center h-full">
                  <h3 className="font-semibold text-lg">{service.name}</h3>

                  <p className="text-muted-foreground">
                    {formatDuration(service.durationMinutes)}
                  </p>

                  <p className="mt-2 font-bold">
                    {service.price.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </p>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>

          <CarouselPrevious className="left-2 top-1/2 -translate-y-1/2 z-10" />
          <CarouselNext className="right-2 top-1/2 -translate-y-1/2 z-10" />
        </Carousel>
      </section>

      <section className="px-6 py-10 bg-background">
        <h2 className="text-2xl font-semibold mb-6 text-center">
          Como funciona
        </h2>

        <div className="grid gap-6 md:grid-cols-3 text-center">
          <div className="flex flex-col items-center">
            <ListCheck size={50} className="text-primary" />
            <p className="text-xl font-bold">1</p>
            <p>Escolha o serviço</p>
          </div>

          <div className="flex flex-col items-center">
            <CalendarDays size={50} className="text-primary" />
            <p className="text-xl font-bold">2</p>
            <p>Selecione o horário</p>
          </div>

          <div className="flex flex-col items-center">
            <BadgeCheck size={50} className="text-primary" />
            <p className="text-xl font-bold">3</p>
            <p>Confirme o agendamento</p>
          </div>
        </div>
      </section>
    </div>
  );
}
