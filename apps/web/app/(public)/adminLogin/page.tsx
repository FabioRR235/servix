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
  const [googleLoading, setGoogleLoading] = useState(false);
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
              disabled={loading || googleLoading}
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

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 shrink-0 text-xs uppercase text-muted-foreground">
                ou
              </span>
              <div className="flex-grow border-t border-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full h-11"
              disabled={loading || googleLoading}
              onClick={async () => {
                setGoogleLoading(true);
                await signIn("google", { callbackUrl: "/admin/agenda" });
              }}
            >
              {googleLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Conectando com Google...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  Entrar com Google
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