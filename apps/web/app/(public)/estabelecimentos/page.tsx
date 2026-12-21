import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";
import { rawDb } from "@/lib/db";
import { resolveLogoUrl } from "@/lib/storage";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function EstabelecimentosPage() {
  const businesses = await rawDb.business.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      logoKey: true,
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="w-full border-b border-border/70 bg-background/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <Image
              src="/logo-servix.png"
              alt="Servix"
              width={120}
              height={40}
              className="h-9 w-auto object-contain"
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="max-w-2xl mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-primary mb-2">
            Encontre um estabelecimento
          </h1>
          <p className="text-muted-foreground">
            Escolha onde deseja agendar seu próximo horário.
          </p>
        </div>

        {businesses.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center">
            <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Store className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-card-foreground mb-1">
              Nenhum estabelecimento disponível no momento
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              Volte em breve ou cadastre seu próprio negócio no Servix.
            </p>
            <Button asChild className="bg-primary text-primary-foreground">
              <Link href="/cadastro-negocio">Cadastrar meu negócio</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((business) => {
              const logoUrl = resolveLogoUrl(business.logoKey);
              return (
                <Link
                  key={business.id}
                  href={`/b/${business.slug}`}
                  className="group rounded-2xl border border-border bg-card p-5 flex items-center justify-between gap-4 hover:border-primary/40 hover:shadow-sm transition"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logoUrl}
                        alt={business.name}
                        className="h-12 w-12 rounded-xl border border-border object-cover shrink-0"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Store className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="font-semibold text-card-foreground truncate group-hover:text-primary transition">
                        {business.name}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Agendar horário
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition shrink-0" />
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
