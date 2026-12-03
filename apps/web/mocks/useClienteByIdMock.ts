// mocks/useClienteByIdMock.ts

import { useEffect, useState } from "react";
import { clientesMock } from "./clientes/clientes";
import { Cliente } from "@/types/cliente";

export function useClienteByIdMock(id: number) {
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const found = clientesMock.find(c => c.id_cliente === id) || null;
      setCliente(found);
      setIsLoading(false);
    }, 300);

    return () => clearTimeout(timeout);
  }, [id]);

  return { cliente, isLoading };
}