import { notFound } from "next/navigation";
import { WelcomePage } from "@/components/welcome/WelcomePage";
import { rawDb } from "@/lib/db";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function BusinessSlugRootPage({ params }: Props) {
  const { slug } = await params;

  const business = await rawDb.business.findUnique({
    where: { slug },
    select: {
      name: true,
      slug: true,
      logoUrl: true,
    },
  });

  if (!business) {
    notFound();
  }

  return (
    <WelcomePage
      businessName={business.name}
      businessSlug={business.slug}
      logoUrl={business.logoUrl}
      ctaHref={`/b/${business.slug}/login`}
    />
  );
}
