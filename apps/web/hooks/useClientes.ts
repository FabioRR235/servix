import { useQuery } from "@tanstack/react-query";
import axios from "axios";

export function useClientes(search: string) {

    return useQuery({
        queryKey: ["clientes", search],
        queryFn: async () => {
            const { data } = await axios.get("/api/clientes", {
                params: { search}
            })
            return data;
        }
    });
}