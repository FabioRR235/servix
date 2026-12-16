"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isPasswordValid, validatePassword } from "@/lib/validations/password";
import { PasswordRequirements } from "@/components/shared/password-requirements";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      toast.error("Token de redefinição ausente.");
      return;
    }
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.valid) {
      toast.error(passwordCheck.error ?? "Senha inválida.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("As senhas não coincidem.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Token inválido ou expirado.");
        return;
      }
      toast.success("Senha atualizada com sucesso! Faça login com a nova senha.");
      router.push("/adminLogin");
    } catch {
      toast.error("Erro ao redefinir senha. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card p-8 shadow-sm">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Redefinir senha</h1>
        <p className="text-sm text-muted-foreground">
          Crie uma nova senha para acessar sua conta no Servix.
        </p>
      </div>

      {!token ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Link inválido ou incompleto. Solicite uma nova redefinição de senha.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm text-muted-foreground" htmlFor="password">
              Nova senha
            </label>
            <Input
              id="password"
              type="password"
              placeholder="Mínimo 8 caracteres (maiúscula, minúscula e especial)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11"
              minLength={8}
              required
            />
            <PasswordRequirements password={password} className="pt-1" />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm text-muted-foreground" htmlFor="confirmPassword">
              Confirmar nova senha
            </label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="Repita a nova senha"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-11"
              minLength={8}
              required
            />
            <PasswordRequirements password={password} className="pt-1" />
          </div>

          <Button
            type="submit"
            className="w-full h-11"
            disabled={loading || !isPasswordValid(password)}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                Atualizar senha
              </>
            )}
          </Button>
        </form>
      )}

      <a
        href="/adminLogin"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para o login
      </a>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <Suspense fallback={<div className="text-sm text-muted-foreground">Carregando...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
