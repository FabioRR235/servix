"use client";

import { Suspense, useState, type FormEvent } from "react";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type Errors = {
  senha?: string;
  confirmar?: string;
};

function NovaSenhaForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");

  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const savedToken = localStorage.getItem("reset_token");

    if (!token || token !== savedToken) {
      toast.error("Token invalido");
      return;
    }

    if (!senha) {
      setErrors({ senha: "Digite uma senha" });
      return;
    }

    if (senha.length < 6) {
      setErrors({ senha: "Minimo de 6 caracteres" });
      return;
    }

    if (senha !== confirmar) {
      setErrors({ confirmar: "Senhas nao coincidem" });
      return;
    }

    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!user) {
      toast.error("Usuario nao encontrado");
      return;
    }

    user.senha = senha;

    localStorage.setItem("user", JSON.stringify(user));

    toast.success("Senha atualizada!");
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 sm:px-6">
      <div className="w-full max-w-sm space-y-5">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-semibold">
            Crie sua nova senha
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-sm text-muted-foreground">Nova senha</p>
            <FormField>
              <Input
                type="password"
                placeholder="Digite sua nova senha"
                value={senha}
                onChange={(event) => {
                  setSenha(event.target.value);
                  setErrors((current) => ({ ...current, senha: undefined }));
                }}
                className={
                  errors.senha
                    ? "border-red-500 focus-visible:ring-red-500"
                    : ""
                }
              />
            </FormField>
            {errors.senha && (
              <p className="text-sm text-red-500">{errors.senha}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-sm text-muted-foreground">Confirmar senha</p>
            <FormField>
              <Input
                type="password"
                placeholder="Confirme sua senha"
                value={confirmar}
                onChange={(event) => {
                  setConfirmar(event.target.value);
                  setErrors((current) => ({
                    ...current,
                    confirmar: undefined,
                  }));
                }}
                className={
                  errors.confirmar
                    ? "border-red-500 focus-visible:ring-red-500"
                    : ""
                }
              />
            </FormField>
            {errors.confirmar && (
              <p className="text-sm text-red-500">{errors.confirmar}</p>
            )}
          </div>

          <Button type="submit" className="w-full">
            Salvar nova senha
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function NovaSenha() {
  return (
    <Suspense fallback={null}>
      <NovaSenhaForm />
    </Suspense>
  );
}
