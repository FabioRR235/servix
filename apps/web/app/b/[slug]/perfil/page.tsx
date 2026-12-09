"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import PerfilPage from "@/app/(cliente)/perfil/page";
import { BottomNav } from "@/components/shared/nav/bottom-nav";

type PublicBusinessMeta = {
  name: string;
  logoUrl: string | null;
};

export default function BusinessPerfilPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const [business, setBusiness] = useState<PublicBusinessMeta | null>(null);

  useEffect(() => {
    async function loadBusiness() {
      const res = await fetch(`/api/public/${slug}/services`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.business) {
        setBusiness({
          name: data.business.name,
          logoUrl: data.business.logoUrl,
        });
      }
    }
    if (slug) void loadBusiness();
  }, [slug]);

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <PerfilPage />
      <BottomNav
        basePath={`/b/${slug}`}
        logoUrl={business?.logoUrl}
        businessName={business?.name}
      />
    </div>
  );
}
