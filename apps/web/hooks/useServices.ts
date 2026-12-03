import {
  createService,
  getServices,
  updateService,
} from "@/services/service-api";
import { Servico } from "@/types";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function useCreateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createService,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["services"],
      });
    },
  });
}

export function useServices() {
  return useQuery<Servico[]>({
    queryKey: ["services"],
    queryFn: getServices,
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateService,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["services"],
      });
    },
  });
}
