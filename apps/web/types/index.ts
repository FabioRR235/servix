export * from "./servico";
export * from "./cliente";
export * from "./agendamento";
export * from "./horarios";
export * from "./pagamento";
export * from "./financeiro";

export type ApiResponse<T> = {
  data: T;
  error?: string;
};
