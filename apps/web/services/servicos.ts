import { servicosMock as initialServicosMock } from "@/mocks/servicos/servicos";
import type { CreateServicoDTO, Servico, UpdateServicoDTO } from "@/types";

let servicos: Servico[] = Object.values(initialServicosMock);

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getServicos(): Promise<Servico[]> {
  await delay(500);
  return [...servicos];
}

export async function createServico(data: CreateServicoDTO): Promise<Servico> {
  await delay(800);

  const novoServico: Servico = {
    id: crypto.randomUUID(),
    ...data,
  };

  servicos = [...servicos, novoServico];

  return novoServico;
}

export async function updateServico(data: UpdateServicoDTO): Promise<Servico> {
  await delay(800);

  const current = servicos.find((servico) => servico.id === data.id);

  if (!current) {
    throw new Error("Servico nao encontrado");
  }

  const updated: Servico = {
    ...current,
    ...data,
  };

  servicos = servicos.map((servico) =>
    servico.id === data.id ? updated : servico,
  );

  return updated;
}

export async function deleteServico(id: string): Promise<void> {
  await delay(800);
  servicos = servicos.filter((servico) => servico.id !== id);
}
