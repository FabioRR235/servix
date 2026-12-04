import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { rawDb } from "@/lib/db";
import { BusinessThemeProvider } from "@/components/shared/BusinessThemeProvider";

type Props = {
  params: Promise<{ slug: string }>;
  children: ReactNode;
};

export default async function BusinessPublicLayout({ params, children }: Props) {
  const { slug } = await params;

  const business = await rawDb.business.findUnique({
    where: { slug },
    select: {
      primaryColor: true,
      secondaryColor: true,
      accentColor: true,
      backgroundColor: true,
    },
  });

  if (!business) {
    notFound();
  }

  return (
    <BusinessThemeProvider
      primaryColor={business.primaryColor}
      secondaryColor={business.secondaryColor}
      accentColor={business.accentColor}
      backgroundColor={business.backgroundColor}
    >
      {children}
    </BusinessThemeProvider>
  );
}
