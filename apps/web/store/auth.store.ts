import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type AuthState = {
    cliente: {
        nome: string;
        telefone: string;
        email?: string;
    } | null;
    setCliente(cliente: AuthState['cliente']): void;
};

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            cliente: null,
            setCliente: (cliente) => set({ cliente }),
        }),
        {
            name: 'auth-storage',
        }
    )
);
