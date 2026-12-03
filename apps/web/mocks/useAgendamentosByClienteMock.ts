
import { useEffect, useState } from "react";
import { AgendamentosMock } from "./agendamentos/agendamentos";
import { Agendamento } from "@/types";

export function useAgendamentosByClienteMock(clienteId: number) {
  const [data, setData] = useState<Agendamento[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const filtered = AgendamentosMock.filter(
        a => Number(a.clienteId) === clienteId
      );

      setData(filtered);
      setIsLoading(false);
    }, 300);

    return () => clearTimeout(timeout);
  }, [clienteId]);

  return { data, isLoading };
}