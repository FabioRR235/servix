"use client";

import { useState } from "react";
import { isPasswordValid } from "@/lib/validations/password";
import { PasswordRequirements } from "@/components/shared/password-requirements";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2, Building2, LogIn, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { PhoneInput } from "@/components/shared/phone-input";
import { registerBusinessSchema } from "@/lib/validations/auth";

export default function CadastroNegocioPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = registerBusinessSchema.safeParse({
      name,
      businessName,
      email,
      phone: phone || undefined,
      password,
    });

    if (!parsed.success) {
      const firstError = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
      toast.error(firstError ?? "Verifique os campos.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao cadastrar negócio.");
        return;
      }

      const loginResult = await signIn("credentials", {
        email: parsed.data.email,
        password: parsed.data.password,
        redirect: false,
      });

      if (loginResult?.error) {
        toast.success("Negócio criado! Faça login para continuar.");
        router.push("/adminLogin");
        return;
      }

      toast.success("Negócio criado com sucesso!");
      router.push("/admin/agenda");
      router.refresh();
    } catch {
      toast.error("Erro inesperado ao cadastrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-6 space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1">
            <Building2 size={14} className="text-primary" />
            <span className="text-xs font-medium text-primary">
              CADASTRO DE NEGÓCIO
            </span>
          </div>
          <h1 className="text-2xl font-bold">Comece a usar o Servix</h1>
          <p className="text-sm text-muted-foreground">
            Crie sua conta e configure seu espaço de agendamentos em segundos.
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Seu nome</p>
            <FormField>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Ana Silva"
                className="h-11"
              />
            </FormField>
          </div>

          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Nome do negócio</p>
            <FormField>
              <Input
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Ex: Studio Ana"
                className="h-11"
              />
            </FormField>
          </div>

          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">E-mail</p>
            <FormField>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ana@servix.com"
                className="h-11"
              />
            </FormField>
          </div>

          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Telefone (opcional)</p>
            <FormField>
              <PhoneInput
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="h-11"
              />
            </FormField>
          </div>

          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Senha</p>
            <FormField>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres (maiúscula, minúscula e especial)"
                  minLength={8}
                  className="h-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </FormField>
            <PasswordRequirements password={password} className="pt-1" />
          </div>

          <Button
            type="submit"
            className="h-11 w-full"
            disabled={loading || !isPasswordValid(password)}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Criando negócio...
              </>
            ) : (
              "Criar meu negócio"
            )}
          </Button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => router.push("/adminLogin")}
              className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
              <LogIn size={14} />
              Já tenho conta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
