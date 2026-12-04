import { auth } from "@/auth";
import { BusinessThemeProvider } from "@/components/shared/BusinessThemeProvider";
import { AdminLayout } from "@/components/shared/nav/admin-layout";
import { rawDb } from "@/lib/db";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const businessId = session?.user?.businessId;

  const business = businessId
    ? await rawDb.business.findUnique({
        where: { id: businessId },
        select: {
          name: true,
          logoUrl: true,
          primaryColor: true,
          secondaryColor: true,
          accentColor: true,
          backgroundColor: true,
        },
      })
    : null;

  return (
    <BusinessThemeProvider
      primaryColor={business?.primaryColor}
      secondaryColor={business?.secondaryColor}
      accentColor={business?.accentColor}
      backgroundColor={business?.backgroundColor}
    >
      <AdminLayout
        businessName={business?.name}
        logoUrl={business?.logoUrl}
        userName={session?.user?.name}
      >
        {children}
      </AdminLayout>
    </BusinessThemeProvider>
  );
}
