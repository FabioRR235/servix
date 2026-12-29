"use client";

import { useEffect, useState } from "react";
import { isPasswordValid, validatePassword } from "@/lib/validations/password";
import { PasswordRequirements } from "@/components/shared/password-requirements";
import { useRouter } from "next/navigation";
import { KeyRound, Save, ShieldCheck, UserCog } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/shared/avatar";
import { PhoneInput } from "@/components/shared/phone-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type AdminProfile = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  role: "ADMIN" | "STAFF";
  businessName: string;
  businessSlug: string;
};

export default function AdminUsuarioPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/admin/me");
        if (!res.ok) {
          toast.error("Não foi possível carregar os dados do usuário.");
          return;
        }
        const data: AdminProfile = await res.json();
        setProfile(data);
        setName(data.name ?? "");
        setEmail(data.email ?? "");
        setPhone(data.phone ?? "");
      } finally {
        setLoading(false);
      }
    }
    void loadProfile();
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Informe nome e e-mail.");
      return;
    }

    try {
      setSavingProfile(true);
      const res = await fetch("/api/admin/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao atualizar perfil.");
        return;
      }
      setProfile(data);
      toast.success("Dados do usuário atualizados!");
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toast.error("Preencha a senha atual e a nova senha.");
      return;
    }
    const passwordCheck = validatePassword(newPassword);
    if (!passwordCheck.valid) {
      toast.error(passwordCheck.error ?? "Senha inválida.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("A confirmação da senha não confere.");
      return;
    }

    try {
      setSavingPassword(true);
      const res = await fetch("/api/admin/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao alterar a senha.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Senha alterada com sucesso!");
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return <p className="p-6 text-sm text-muted-foreground">Carregando...</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar
            nome={name || profile?.name || "Admin"}
            src={profile?.image}
            size="lg"
          />
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <UserCog className="size-6 text-primary" />
              Usuário Admin
            </h1>
            <p className="text-sm text-muted-foreground">
              {profile?.businessName || "Negócio"} •{" "}
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <ShieldCheck className="size-3.5 text-primary" />
                {profile?.role === "ADMIN" ? "Administrador" : "Equipe"}
              </span>
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 rounded-2xl border border-border bg-card p-6 text-card-foreground"
      >
        <h2 className="text-lg font-semibold">Dados da conta</h2>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Nome</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Seu nome"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">E-mail</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Telefone</label>
            <PhoneInput
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(11) 99999-9999"
            />
          </div>
        </div>

        <Button type="submit" disabled={savingProfile} className="gap-2">
          <Save className="size-4" />
          {savingProfile ? "Salvando..." : "Salvar dados"}
        </Button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="space-y-4 rounded-2xl border border-border bg-card p-6 text-card-foreground"
      >
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <KeyRound className="size-5 text-primary" />
          Alterar senha
        </h2>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Senha atual</label>
          <Input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Digite sua senha atual"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nova senha</label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres (maiúscula, minúscula e especial)"
              minLength={8}
            />
            <PasswordRequirements password={newPassword} className="pt-1" />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Confirmar nova senha</label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repita a nova senha"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="secondary"
          disabled={savingPassword || !isPasswordValid(newPassword)}
          className="gap-2"
        >
          <KeyRound className="size-4" />
          {savingPassword ? "Alterando..." : "Atualizar senha"}
        </Button>
      </form>
    </div>
  );
}
