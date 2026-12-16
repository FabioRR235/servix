"use client";

import { useState } from "react";
import { isPasswordValid } from "@/lib/validations/password";
import { PasswordRequirements } from "@/components/shared/password-requirements";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/shared/phone-input";

export default function AcceptInvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await fetch("/api/public/invites/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: params.token,
          name: name.trim() || undefined,
          phone: phone.trim() || undefined,
          password: password || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requiresLogin) {
          toast.info("Faça login com sua conta existente para aceitar o convite.");
          router.push(`/adminLogin?callbackUrl=/convite/${params.token}`);
          return;
        }
        toast.error(data.error ?? "Não foi possível aceitar o convite.");
        return;
      }

      toast.success("Convite aceito! Você já pode acessar o painel.");
      router.push("/adminLogin");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Aceitar convite</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Complete seus dados para entrar na equipe. Se você já possui conta, clique em
          aceitar após entrar.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-sm font-medium">Nome completo</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Seu nome"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Telefone (opcional)</label>
          <PhoneInput
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(11) 99999-9999"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">
            Senha (mínimo 8 caracteres, com maiúscula, minúscula e especial)
          </label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="********"
          />
          <PasswordRequirements password={password} className="pt-1" />
        </div>
        <Button
          type="submit"
          className="w-full"
          disabled={submitting || !isPasswordValid(password)}
        >
          {submitting ? "Processando..." : "Aceitar convite"}
        </Button>
      </form>
    </div>
  );
}
