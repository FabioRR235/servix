import { useEffect, useState } from "react";
import { clientesMock } from "./clientes";
import { Cliente } from "@/types/cliente";

export function useClientesMock(search: string) {
  const [data, setData] = useState<Cliente[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const filtered = clientesMock.filter((cliente) =>
        cliente.nome.toLowerCase().includes(search.toLowerCase()) ||
        cliente.telefone.includes(search)
      );

      setData(filtered);
      setIsLoading(false);
    }, 500);

    return () => clearTimeout(timeout);
  }, [search]);

  return { data, isLoading };
}