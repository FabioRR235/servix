"use client";

import { useMemo, useState } from "react";
import { BanknoteX, Search, SlidersHorizontal, Star, Users, X } from "lucide-react";

import { ClienteRow } from "@/components/clientes/ClienteRow";
import { EmptyState } from "@/components/shared/emptys-state";
import { Input } from "@/components/ui/input";
import { useClients } from "@/hooks/useClients";
import type { Client } from "@/types";

export default function ClientesPage() {
  const [search, setSearch] = useState("");
  const [favoriteOverrides, setFavoriteOverrides] = useState<Record<string, boolean>>({});
  const [showFavoritos, setShowFavoritos] = useState(false);
  const [showPendentes, setShowPendentes] = useState(false);

  const { data = [], isLoading } = useClients(search);

  const clientes = useMemo<Client[]>(() => {
    return data.map((client) => ({
      ...client,
      isFavorite: favoriteOverrides[client.id] ?? client.isFavorite,
    }));
  }, [data, favoriteOverrides]);

  const filtered = clientes
    .filter((client) => (showFavoritos ? client.isFavorite : true))
    .filter((client) => (showPendentes ? client.hasPendingPayment : true));

  const hasActiveFilters = showFavoritos || showPendentes || search.length > 0;

  function toggleFavorito(id: string) {
    setFavoriteOverrides((current) => {
      const client = clientes.find((item) => item.id === id);

      return {
        ...current,
        [id]: !(current[id] ?? client?.isFavorite),
      };
    });
  }

  function clearFilters() {
    setSearch("");
    setShowFavoritos(false);
    setShowPendentes(false);
  }

  return (
    <div className="flex flex-col gap-6 pb-8">
      <section className="rounded-2xl border bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Users className="size-5" />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight">Clientes</h1>
                <p className="text-sm text-muted-foreground">
                  Gerencie sua base de clientes
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-muted/40 px-4 py-3 text-sm">
            <span className="font-semibold text-primary">{filtered.length}</span>{" "}
            cliente(s) encontrado(s)
          </div>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />

            <Input
              placeholder="Buscar por nome ou telefone..."
              className="h-12 rounded-2xl border-muted bg-muted/30 pl-12 pr-10 text-base transition focus-visible:ring-primary"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowFavoritos((value) => !value)}
              className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                showFavoritos
                  ? "bg-yellow-400 text-black shadow-sm"
                  : "bg-muted text-foreground hover:bg-muted/70"
              }`}
            >
              <Star className="size-5" />
              Favoritos
            </button>

            <button
              type="button"
              onClick={() => setShowPendentes((value) => !value)}
              className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                showPendentes
                  ? "bg-red-500 text-white shadow-sm"
                  : "bg-muted text-foreground hover:bg-muted/70"
              }`}
            >
              <BanknoteX className="size-5" />
              Pendentes
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <SlidersHorizontal className="size-5" />
                Limpar
              </button>
            )}
          </div>
        </div>
      </section>

      {isLoading && (
        <div className="grid gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-2xl border bg-white shadow-sm"
            />
          ))}
        </div>
      )}

      {!isLoading && filtered.length > 0 && (
        <div className="grid gap-3">
          {filtered.map((cliente) => (
            <div
              key={cliente.id}
              className="rounded-2xl transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <ClienteRow
                cliente={cliente}
                onToggleFavorito={toggleFavorito}
              />
            </div>
          ))}
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <EmptyState
          icon={Users}
          title="Nenhum cliente encontrado"
          description={
            hasActiveFilters
              ? "Tente limpar os filtros ou buscar por outro nome."
              : "Ainda não há clientes cadastrados."
          }
        />
      )}
    </div>
  );
}