"use client";

import { z } from "zod";
import { Banknote, Clock, Scissors } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const serviceSchema = z.object({
  name: z
    .string()
    .min(2, "Nome muito curto")
    .max(50, "Nome muito longo")
    .trim(),

  durationMinutes: z.coerce
    .number<number>()
    .min(1, "Duração deve ser maior que 0")
    .max(480, "Máximo 8h"),

  price: z.coerce
    .number<number>()
    .min(1, "Valor não pode ser menor que 0")
    .max(10000, "Valor muito alto")
    .refine((val) => !isNaN(val), "Valor obrigatório"),
});

export type ServiceFormData = z.infer<typeof serviceSchema>;

type Props = {
  defaultValues: ServiceFormData;
  onSubmit: (data: ServiceFormData) => void;
};

export function ServiceForm({ defaultValues, onSubmit }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ServiceFormData>({
    resolver: zodResolver(serviceSchema),
    defaultValues,
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <Field>
        <FieldLabel className="flex items-center gap-2 text-sm font-semibold">
          <Scissors className="size-4 text-primary" />
          Nome do serviço
        </FieldLabel>

        <Input
          {...register("name")}
          placeholder="Ex: Corte feminino"
          className="h-12 rounded-2xl text-base"
        />

        <FieldError>{errors.name?.message}</FieldError>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel className="flex items-center gap-2 text-sm font-semibold">
            <Clock className="size-4 text-primary" />
            Duração
          </FieldLabel>

          <Input
            type="number"
            placeholder="30"
            {...register("durationMinutes")}
            className="h-12 rounded-2xl text-base"
          />

          <p className="text-xs text-muted-foreground">
            Informe a duração em minutos.
          </p>

          <FieldError>{errors.durationMinutes?.message}</FieldError>
        </Field>

        <Field>
          <FieldLabel className="flex items-center gap-2 text-sm font-semibold">
            <Banknote className="size-4 text-primary" />
            Valor
          </FieldLabel>

          <Input
            type="number"
            step="0.01"
            placeholder="0,00"
            {...register("price")}
            className="h-12 rounded-2xl text-base"
          />

          <p className="text-xs text-muted-foreground">
            Valor cobrado pelo serviço.
          </p>

          <FieldError>{errors.price?.message}</FieldError>
        </Field>
      </div>

      <Button
        type="submit"
        className="h-12 w-full rounded-2xl text-base font-bold"
      >
        Salvar serviço
      </Button>
    </form>
  );
}