"use client";

import { useEffect, useState } from "react";
import { UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type MemberRow = {
  id: string;
  role: "ADMIN" | "STAFF";
  isActive: boolean;
  canAcceptAppointments: boolean;
  user: { name: string; email: string };
};

type InviteStatus = "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";

type InviteRow = {
  id: string;
  email: string;
  role: "ADMIN" | "STAFF";
  status: InviteStatus;
  expiresAt: string;
};

const INVITE_STATUS_LABELS: Record<InviteStatus, string> = {
  PENDING: "Pendente",
  ACCEPTED: "Aceito",
  EXPIRED: "Expirado",
  REVOKED: "Cancelado",
};

export default function EquipePage() {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"STAFF" | "ADMIN">("STAFF");
  const [loading, setLoading] = useState(true);

  async function loadTeam() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/team");
      if (!res.ok) return;
      const data = await res.json();
      setMembers(data.members ?? []);
      setInvites(data.invites ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTeam();
  }, []);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Erro ao enviar convite.");
      return;
    }
    toast.success("Convite criado!");
    setEmail("");
    void loadTeam();
  }

  async function toggleActive(member: MemberRow) {
    const res = await fetch(`/api/admin/team/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !member.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Erro ao atualizar membro.");
      return;
    }
    if (data.futureAppointmentsCount > 0) {
      toast.warning(
        `Membro desativado. Atenção: há ${data.futureAppointmentsCount} agendamento(s) futuro(s).`,
      );
    } else {
      toast.success("Status atualizado.");
    }
    void loadTeam();
  }

  return (
    <div className="mx-auto  space-y-6 p-6">
      <div className="flex items-center gap-2">
        <Users className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">Equipe</h1>
      </div>

      <form onSubmit={handleInvite} className="flex flex-wrap gap-3 rounded-2xl border border-border bg-card p-5">
        <Input
          type="email"
          placeholder="E-mail do profissional"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as "STAFF" | "ADMIN")}
          className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="STAFF">Profissional (STAFF)</option>
          <option value="ADMIN">Administrador (ADMIN)</option>
        </select>
        <Button type="submit" className="gap-2">
          <UserPlus className="size-4" />
          Convidar
        </Button>
      </form>

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando equipe...</p>
      ) : (
        <div className="space-y-3">
          {members.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-2xl border border-border bg-card p-4">
              <div>
                <p className="font-semibold">{m.user.name}</p>
                <p className="text-xs text-muted-foreground">
                  {m.user.email} • {m.role}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => toggleActive(m)}>
                {m.isActive ? "Desativar" : "Ativar"}
              </Button>
            </div>
          ))}

          {invites.length > 0 && (
            <div className="pt-4">
              <h2 className="mb-2 text-sm font-semibold text-muted-foreground">
                Convites pendentes
              </h2>
              {invites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-sm"
                >
                  <div>
                    <span className="font-medium">{inv.email}</span>{" "}
                    <span className="text-muted-foreground">({inv.role})</span>{" "}
                    <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                      {INVITE_STATUS_LABELS[inv.status] ?? inv.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {inv.status !== "ACCEPTED" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          const res = await fetch("/api/admin/team", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ email: inv.email, role: inv.role }),
                          });
                          if (!res.ok) {
                            const err = await res.json().catch(() => null);
                            toast.error(err?.error ?? "Erro ao reenviar convite");
                            return;
                          }
                          toast.success("Convite reenviado!");
                          void loadTeam();
                        }}
                      >
                        Reenviar
                      </Button>
                    )}
                    {inv.status === "PENDING" && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={async () => {
                          const res = await fetch(`/api/admin/team/invites/${inv.id}`, {
                            method: "DELETE",
                          });
                          if (!res.ok) {
                            const err = await res.json().catch(() => null);
                            toast.error(err?.error ?? "Erro ao cancelar convite");
                            return;
                          }
                          toast.success("Convite cancelado!");
                          void loadTeam();
                        }}
                      >
                        Cancelar
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
