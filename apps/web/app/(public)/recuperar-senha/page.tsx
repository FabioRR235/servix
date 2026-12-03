"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { toast } from "sonner";

type Errors = {
  email?: string;
};

const recuperarSchema = z.object({
  email: z
    .string()
    .min(1, "Digite seu e-mail.")
    .email("Digite um e-mail válido."),
});

export default function RecuperarSenha() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  async function handleContinue(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const recuperarResult = recuperarSchema.safeParse({
      email,
    });

    if (!recuperarResult.success) {
      const fieldErrors = recuperarResult.error.flatten().fieldErrors;

      setErrors({
        email: fieldErrors.email?.[0],
      });

      toast.error(
        fieldErrors.email?.[0] || "Verifique os campos obrigatórios.",
      );
      if (!recuperarResult.success) {
        const fieldErrors = recuperarResult.error.flatten().fieldErrors;

        setErrors({
          email: fieldErrors.email?.[0],
        });

        toast.error(
          fieldErrors.email?.[0] || "Verifique os campos obrigatórios.",
        );
        return;
      }
    }

    setLoading(true);

    setTimeout(() => {
      const user = JSON.parse(localStorage.getItem("user") || "null");

      if (!user || user.email !== email) {
        toast.error("E-mail não encontrado");
        setLoading(false);
        return;
      }

      const token = Math.random().toString(36).substring(2);

      localStorage.setItem("reset_token", token);

      toast.success("Email enviado (simulado)");

      setLoading(false);
      router.push(`/nova-senha?token=${token}`);
    }, 1000);
  }
  return (
    <div className="flex min-h-screen items-center justify-center px-4 sm:px-6">
      <div className="w-full max-w-sm space-y-5">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-semibold">
            Recuperar Senha
          </h1>
        </div>

        <form className="space-y-4" onSubmit={handleContinue}>
          {/* EMAIL */}
          <div className="space-y-1.5">
            <p className="text-sm text-muted-foreground">E-mail da Conta</p>
            <FormField>
              <Input
                id="email"
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                className={
                  errors.email
                    ? "border-red-500 focus-visible:ring-red-500"
                    : ""
                }
              />
            </FormField>

            {errors.email && (
              <p className="text-sm text-red-500">{errors.email}</p>
            )}
          </div>

          <Button
            className="w-full flex items-center justify-center gap-2 cursor-pointer"
            type="submit"
            disabled={loading}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Carregando..." : "Recuperar Senha"}
          </Button>
        </form>
      </div>
    </div>
  );
}
