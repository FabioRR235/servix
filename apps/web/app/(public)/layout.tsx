import { BusinessThemeProvider } from "@/components/shared/BusinessThemeProvider";
import { getActiveBusiness } from "@/lib/active-business";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const business = await getActiveBusiness();

  return (
    <BusinessThemeProvider
      primaryColor={business?.primaryColor}
      secondaryColor={business?.secondaryColor}
      accentColor={business?.accentColor}
      backgroundColor={business?.backgroundColor}
    >
      {children}
    </BusinessThemeProvider>
  );
}
