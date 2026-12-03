import { Servico } from "@/types/servico";

export async function getServices(): Promise<Servico[]> {
  const response = await fetch("/api/admin/services");

  if (!response.ok) {
    throw new Error("Erro ao buscar serviços");
  }

  return response.json();
}

// services/service-api.ts

export async function createService(data: {
  name: string;
  price: number;
  durationMinutes: number;
  isActive: true;
}): Promise<Servico> {
  const response = await fetch("/api/admin/services", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Erro ao criar serviço");
  }

  return response.json();
}

export async function updateService(data: {
  id: string;

  name: string;
  price: number;
  durationMinutes: number;

  isActive: boolean;
}) {
  const response = await fetch(`/api/admin/services/${data.id}`, {
    method: "PUT",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Erro ao atualizar");
  }

  return response.json();
}