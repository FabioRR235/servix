"use client";

import { useQuery } from "@tanstack/react-query";
import { getClientById, getClients } from "@/services/clients.service";

export function useClients(search = "") {
  return useQuery({
    queryKey: ["clients", search],
    queryFn: async () => {
      const clients = await getClients();
      const normalizedSearch = search.trim().toLowerCase();

      if (!normalizedSearch) return clients;

      return clients.filter(
        (client) =>
          client.name.toLowerCase().includes(normalizedSearch) ||
          client.phone.includes(normalizedSearch),
      );
    },
  });
}

export function useClientById(id: string) {
  return useQuery({
    queryKey: ["clients", id],
    queryFn: () => getClientById(id),
    enabled: Boolean(id),
  });
}
