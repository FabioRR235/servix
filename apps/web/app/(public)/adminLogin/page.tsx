"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";

import {
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  ShieldCheck,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email || !senha) {
      toast.error("Informe e-mail e senha.");
      return;
    }

    try {
      setLoading(true);
      const result = await signIn("credentials", {
        email,
        password: senha,
        redirect: false,
      });

      if (result?.error) {
        if (result.code === "EMAIL_NOT_VERIFIED") {
          setUnverifiedEmail(email);
          toast.error("Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.");
        } else {
          setUnverifiedEmail(null);
          toast.error("E-mail ou senha inválidos.");
        }
        return;
      }

      toast.success("Login realizado com sucesso!");
      const sessionRes = await fetch("/api/auth/session");
      const sessionData = sessionRes.ok ? await sessionRes.json() : null;
      if (sessionData?.user?.isSuperAdmin && !sessionData?.user?.businessId) {
        router.push("/super-admin");
      } else {
        router.push("/admin/agenda");
      }
      router.refresh();
    } catch {
      toast.error("Erro ao entrar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Banner */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary text-white">
        <div className="flex flex-col justify-center items-center px-16">
          <div className="mb-6 flex items-center gap-2 rounded-full bg-white/10 px-4 py-2">
            <ShieldCheck size={18} />
            <span className="text-sm font-medium">
              Área Administrativa
            </span>
          </div>

          <h2 className="text-center text-5xl font-bold mb-6">
            Controle seu negócio com eficiência
          </h2>

          <p className="max-w-md text-center text-lg opacity-90">
            Gerencie agendamentos, clientes, horários,
            serviços e finanças em um único painel.
          </p>

          <Image
            width={500}
            height={500}
            src="/admin-destaque.svg"
            alt="Painel Administrativo"
            className="mt-10 max-w-md"
          />
        </div>
      </div>

      {/* Form */}
      <div className="flex w-full items-center justify-center px-6 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="mb-8 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1">
              <ShieldCheck
                size={14}
                className="text-primary"
              />
              <span className="text-xs font-medium text-primary">
                LOGIN ADMINISTRATIVO
              </span>
            </div>

            <h1 className="text-3xl font-bold">
              Acesse o painel administrativo
            </h1>

            <p className="text-muted-foreground">
              Entre com suas credenciais para acessar
              as ferramentas de gestão da Servix.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <p className="text-sm text-muted-foreground">
                E-mail
              </p>

              <FormField>
                <Input
                  type="email"
                  placeholder="admin@servix.com"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  className="h-11"
                />
              </FormField>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Senha
                </p>
                <a
                  href="/forgot-password"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Esqueci minha senha
                </a>
              </div>

              <FormField>
                <div className="relative">
                  <Input
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Digite sua senha"
                    value={senha}
                    onChange={(e) =>
                      setSenha(e.target.value)
                    }
                    className="h-11"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (prev) => !prev,
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </FormField>
            </div>

            {unverifiedEmail && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 space-y-2">
                <p>
                  Sua conta ainda não foi confirmada. Verifique sua caixa de entrada ou solicite um novo link.
                </p>
                <button
                  type="button"
                  disabled={resending}
                  onClick={async () => {
                    try {
                      setResending(true);
                      const res = await fetch("/api/auth/resend-verification", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email: unverifiedEmail }),
                      });
                      const data = await res.json().catch(() => ({}));
                      if (!res.ok) {
                        toast.error(data.error ?? "Não foi possível reenviar.");
                      } else {
                        toast.success(data.message ?? "E-mail de confirmação reenviado.");
                      }
                    } catch {
                      toast.error("Erro ao reenviar confirmação.");
                    } finally {
                      setResending(false);
                    }
                  }}
                  className="font-medium text-primary hover:underline disabled:opacity-50"
                >
                  {resending ? "Reenviando..." : "Reenviar e-mail de confirmação"}
                </button>
              </div>
            )}

            <Button
              className="w-full h-11"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Entrar no painel
                </>
              )}
            </Button>

            <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-3">
              <p className="text-xs text-muted-foreground">
                Esta área é destinada exclusivamente
                para administradores e colaboradores
                autorizados.
              </p>
            </div>

            <div className="flex items-center justify-between text-center">
              <button
                type="button"
                onClick={() => router.push("/cadastro-negocio")}
                className="text-sm text-primary hover:underline"
              >
                Cadastrar meu negócio
              </button>
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="text-sm text-primary hover:underline"
              >
                Sou cliente
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}