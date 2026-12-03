"use client";

import { useState } from "react";
import { BadgePlus, Scissors } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/emptys-state";
import { ServiceCard } from "@/components/servicos/ServiceCard";
import { ServiceModal } from "@/components/servicos/ServiceModal";
import { ServiceFormData } from "@/components/servicos/ServiceForm";

import {
  useCreateService,
  useServices,
  useUpdateService,
} from "@/hooks/useServices";

import { Servico } from "@/types";

type ModalMode = "create" | "edit";

export default function ServicosPage() {
  const { data: servicos = [], isLoading } = useServices();
  const createMutation = useCreateService();
  const updateMutation = useUpdateService();

  const [modal, setModal] = useState<{
    isOpen: boolean;
    mode: ModalMode;
    servico: Servico | null;
  }>({
    isOpen: false,
    mode: "create",
    servico: null,
  });

  async function handleSubmit(data: ServiceFormData) {
    const toastId = toast.loading("Salvando serviço...");

    try {
      if (modal.mode === "create") {
        await createMutation.mutateAsync({
          name: data.name,
          price: data.price,
          durationMinutes: data.durationMinutes,
          isActive: true,
        });
      }

      if (modal.mode === "edit") {
        if (!modal.servico) return;

        await updateMutation.mutateAsync({
          id: modal.servico.id,
          name: data.name,
          price: data.price,
          durationMinutes: data.durationMinutes,
          isActive: modal.servico.isActive,
        });
      }

      toast.success("Serviço salvo 🚀", {
        id: toastId,
      });

      setModal({
        isOpen: false,
        mode: "create",
        servico: null,
      });
    } catch {
      toast.error("Erro ao salvar ❌", {
        id: toastId,
      });
    }
  }

  async function handleToggleActive(servico: Servico, value: boolean) {
    const toastId = toast.loading("Atualizando status...");

    try {
      await updateMutation.mutateAsync({
        id: servico.id,
        name: servico.name,
        price: servico.price,
        durationMinutes: servico.durationMinutes,
        isActive: value,
      });

      toast.success("Status atualizado ⚡", {
        id: toastId,
      });
    } catch {
      toast.error("Erro ao atualizar ❌", {
        id: toastId,
      });
    }
  }

  function openCreateModal() {
    setModal({
      isOpen: true,
      mode: "create",
      servico: null,
    });
  }

  function openEditModal(servico: Servico) {
    setModal({
      isOpen: true,
      mode: "edit",
      servico,
    });
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-3xl border bg-white" />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-44 animate-pulse rounded-3xl border bg-white"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-8">
      <section className="rounded-3xl border bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Scissors className="size-7" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Serviços
              </h1>

              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                Gerencie os serviços oferecidos.
              </p>
            </div>
          </div>

          <Button
            size="lg"
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-bold lg:w-auto"
            onClick={openCreateModal}
          >
            <BadgePlus className="size-6" />
            Adicionar serviço
          </Button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-muted/40 px-4 py-3">
            <p className="text-xs font-medium text-muted-foreground">
              Total cadastrado
            </p>
            <strong className="text-xl text-foreground">{servicos.length}</strong>
          </div>

          <div className="rounded-2xl bg-emerald-50 px-4 py-3">
            <p className="text-xs font-medium text-emerald-700">Ativos</p>
            <strong className="text-xl text-emerald-800">
              {servicos.filter((servico) => servico.isActive).length}
            </strong>
          </div>

          <div className="rounded-2xl bg-zinc-100 px-4 py-3">
            <p className="text-xs font-medium text-zinc-600">Inativos</p>
            <strong className="text-xl text-zinc-800">
              {servicos.filter((servico) => !servico.isActive).length}
            </strong>
          </div>
        </div>
      </section>

      {servicos.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title="Nenhum serviço cadastrado"
          description="Adicione os serviços que você oferece."
          action={{
            label: "Adicionar serviço",
            onClick: openCreateModal,
          }}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {servicos.map((servico) => (
            <ServiceCard
              key={servico.id}
              servico={servico}
              onToggleActive={handleToggleActive}
              onEdit={openEditModal}
            />
          ))}
        </div>
      )}

      <ServiceModal
        open={modal.isOpen}
        mode={modal.mode}
        servico={modal.servico}
        onClose={() =>
          setModal({
            isOpen: false,
            mode: "create",
            servico: null,
          })
        }
        onSubmit={handleSubmit}
      />
    </div>
  );
}