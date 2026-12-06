// app/(public)/page.tsx
import { WelcomePage } from "@/components/welcome/WelcomePage";
import { getActiveBusiness } from "@/lib/active-business";

export default async function Home() {
  const business = await getActiveBusiness();

  return (
    <WelcomePage
      businessName={business?.name}
      businessSlug={business?.slug}
      logoUrl={business?.logoUrl}
    />
  );
}
