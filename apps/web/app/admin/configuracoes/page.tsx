"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Palette, Save, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SettingsSkeleton } from "@/components/shared/admin-skeletons";
import { getAccessibleForeground, isValidHexColor } from "@/lib/theme";
import { buildPublicBookingUrl } from "@/lib/public-links";

export default function ConfiguracoesPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#850E35");
  const [secondaryColor, setSecondaryColor] = useState("#EE6983");
  const [accentColor, setAccentColor] = useState("#FFC4C4");
  const [backgroundColor, setBackgroundColor] = useState("#F5F5F5");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/settings");
        if (!res.ok) return;
        const data = await res.json();
        setName(data.name ?? "");
        setSlug(data.slug ?? "");
        setPrimaryColor(data.primaryColor ?? "#850E35");
        setSecondaryColor(data.secondaryColor ?? "#EE6983");
        setAccentColor(data.accentColor ?? "#FFC4C4");
        setBackgroundColor(data.backgroundColor ?? "#F5F5F5");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (
      !isValidHexColor(primaryColor) ||
      !isValidHexColor(secondaryColor) ||
      !isValidHexColor(accentColor) ||
      !isValidHexColor(backgroundColor)
    ) {
      toast.error("Informe cores em formato hex válido (#RRGGBB).");
      return;
    }

    try {
      setSaving(true);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          primaryColor,
          secondaryColor,
          accentColor,
          backgroundColor,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao salvar configurações.");
        return;
      }
      toast.success("Configurações salvas com sucesso!");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const contrast = getAccessibleForeground(primaryColor);
  const bgContrast = getAccessibleForeground(backgroundColor);

  if (loading) {
    return <SettingsSkeleton />;
  }

  return (
    <div className="mx-auto space-y-3 p-1">
      <div>
        <h1 className="text-2xl font-bold">Configurações e Marca</h1>
        <p className="text-sm text-muted-foreground">
          Link público:{" "}
          {slug ? (
            <Link
              href={buildPublicBookingUrl(slug)}
              target="_blank"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              {buildPublicBookingUrl(slug)}
              <ExternalLink className="size-3" />
            </Link>
          ) : (
            <code>/b/...</code>
          )}
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-border bg-card p-6"
      >
        <div className="space-y-2">
          <label className="text-sm font-medium">Nome do negócio</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-sm font-medium">
              <Palette className="size-4" /> Primária
            </label>
            <div className="flex gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-10 w-12 rounded border"
              />
              <Input
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Secundária</label>
            <div className="flex gap-2">
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="h-10 w-12 rounded border"
              />
              <Input
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Destaque</label>
            <div className="flex gap-2">
              <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="h-10 w-12 rounded border" />
              <Input value={accentColor} onChange={(e) => setAccentColor(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Fundo (Background)</label>
            <div className="flex gap-2">
              <input type="color" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)} className="h-10 w-12 rounded border" />
              <Input value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)} />
            </div>
          </div>
        </div>

        <div
          className="rounded-xl border border-border p-4"
          style={
            isValidHexColor(backgroundColor)
              ? { backgroundColor, color: bgContrast.foreground }
              : undefined
          }
        >
          <p className="mb-2 text-xs font-medium opacity-80">
            Preview em tempo real (contraste WCAG: {contrast.ratio}:1{" "}
            {contrast.meetsWcagAa ? "✓ AA" : "⚠ Baixo contraste"})
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              style={{ backgroundColor: primaryColor, color: contrast.foreground }}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              Agendar horário em {name || "Seu Negócio"}
            </button>
            <span
              style={{
                backgroundColor: secondaryColor,
                color: getAccessibleForeground(secondaryColor).foreground,
              }}
              className="rounded-lg px-3 py-1.5 text-xs font-medium"
            >
              Secundária
            </span>
            <span
              style={{
                backgroundColor: accentColor,
                color: getAccessibleForeground(accentColor).foreground,
              }}
              className="rounded-lg px-3 py-1.5 text-xs font-medium"
            >
              Destaque
            </span>
          </div>
        </div>

        <Button type="submit" disabled={saving} className="gap-2">
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          {saving ? "Salvando..." : "Salvar configurações"}
        </Button>
      </form>
    </div>
  );
}
