"use client";

import { BadgePlus, Pencil } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";


import { ServiceForm, ServiceFormData } from "./ServiceForm";

import { Servico } from "@/types/servico";

type ModalMode = "create" | "edit";

type Props = {
  open: boolean;
  mode: ModalMode;
  servico: Servico | null;
  onClose: () => void;
  onSubmit: (data: ServiceFormData) => void;
};

export function ServiceModal({
  open,
  mode,
  servico,
  onClose,
  onSubmit,
}: Props) {
  const Icon = mode === "create" ? BadgePlus : Pencil;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:max-w-2xl sm:p-8">
        <DialogHeader>
          <div className="mb-2 flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Icon className="size-6" />
            </div>

            <div>
              <DialogTitle className="text-xl font-bold sm:text-2xl">
                {mode === "create" && "Novo serviço"}
                {mode === "edit" && "Editar serviço"}
              </DialogTitle>

              <p className="mt-1 text-sm text-muted-foreground">
                {mode === "create"
                  ? "Preencha as informações para cadastrar um novo serviço."
                  : "Atualize as informações do serviço selecionado."}
              </p>
            </div>
          </div>
        </DialogHeader>

        <ServiceForm
          key={`${mode}-${servico?.id ?? "new"}`}
          defaultValues={
            servico
              ? {
                  name: servico.name,
                  durationMinutes: servico.durationMinutes,
                  price: servico.price,
                }
              : {
                  name: "",
                  durationMinutes: 30,
                  price: 0,
                }
          }
          onSubmit={onSubmit}
        />
      </DialogContent>
    </Dialog>
  );
}